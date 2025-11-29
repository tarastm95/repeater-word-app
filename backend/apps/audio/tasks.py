from celery import shared_task
from django.core.files import File
from django.utils import timezone
from apps.lexicon.models import Word, WordStatus
from apps.audio.models import AudioAsset, TTSJob, TTSJobStatus, AudioKind
from apps.audio.services import OpenAITTSService
import os


@shared_task
def generate_word_audio_task(word_id):
    """
    Celery task to generate audio for a word
    1. Translate if needed
    2. Generate TTS for EN and UK
    3. Save AudioAsset records
    4. Update Word status
    """
    import logging
    logger = logging.getLogger(__name__)
    
    try:
        logger.info(f'🎵 Starting audio generation task for word_id: {word_id}')
        word = Word.objects.get(id=word_id)
        logger.info(f'   Word found: {word.en_text}, current status: {word.status}, translation: {word.uk_text}')
        
        # Create or get TTSJob
        tts_job, created = TTSJob.objects.get_or_create(
            word=word,
            status=TTSJobStatus.QUEUED,
            defaults={}
        )
        
        if not created and tts_job.status == TTSJobStatus.RUNNING:
            logger.warning(f'   Task already running for word {word_id}, skipping')
            return
        
        logger.info(f'   TTSJob created: {created}, status: {tts_job.status}')
        tts_job.status = TTSJobStatus.RUNNING
        tts_job.started_at = timezone.now()
        tts_job.save()
        
        word.status = WordStatus.PENDING
        word.save()
        logger.info(f'   Updated word status to PENDING')
        
        service = OpenAITTSService()
        logger.info(f'   OpenAI service initialized')
        
        # Translate if needed
        if not word.uk_text or not word.uk_text.strip():
            logger.info(f'   Translation needed, starting translation...')
            try:
                # Спробуємо перекласти кілька разів, якщо потрібно
                max_retries = 3
                translation = None
                last_error = None
                
                for attempt in range(max_retries):
                    try:
                        logger.info(f'   Translation attempt {attempt + 1}/{max_retries} for: {word.en_text}')
                        translation = service.translate_text(word.en_text, target_language='ukrainian')
                        logger.info(f'   Translation received: {translation}')
                        
                        # Перевіряємо, що переклад не порожній і не дорівнює оригіналу
                        if translation and translation.strip() and translation.strip().lower() != word.en_text.strip().lower():
                            logger.info(f'   ✅ Valid translation: {translation}')
                            break
                        elif attempt < max_retries - 1:
                            logger.warning(f'   ⚠️ Invalid translation (empty or same as original), retrying...')
                            continue
                    except Exception as e:
                        logger.error(f'   ❌ Translation attempt {attempt + 1} failed: {e}')
                        last_error = e
                        if attempt < max_retries - 1:
                            continue
                        raise
                
                if not translation or not translation.strip():
                    raise Exception(f"Translation is empty after {max_retries} attempts")
                
                word.uk_text = translation.strip()
                word.save()
                logger.info(f'   ✅ Translation saved: {word.uk_text}')
            except Exception as e:
                logger.error(f'   ❌ Translation failed: {e}')
                tts_job.status = TTSJobStatus.FAILED
                tts_job.error = f"Translation failed: {str(e)}"
                tts_job.finished_at = timezone.now()
                tts_job.save()
                word.status = WordStatus.FAILED
                word.save()
                return
        else:
            logger.info(f'   Translation already exists: {word.uk_text}')
        
        # Generate audio for English
        try:
            logger.info(f'   🎤 Generating English audio for: {word.en_text}')
            # Використовуємо gpt-4o-mini-tts для кращої якості
            en_audio_path = service.generate_audio(
                text=word.en_text,
                voice='alloy',
                model='gpt-4o-mini-tts',  # Нова модель для кращої якості
                format='mp3',
                instructions='Speak clearly, in English, with natural pace and pronunciation.'
            )
            logger.info(f'   ✅ English audio generated: {en_audio_path}')
            
            # Create AudioAsset for English
            with open(en_audio_path, 'rb') as f:
                # Завжди видаляємо старий файл перед збереженням нового
                existing_en_asset = AudioAsset.objects.filter(word=word, kind=AudioKind.EN).first()
                if existing_en_asset and existing_en_asset.file:
                    logger.info(f'   🗑️ Deleting old English audio file: {existing_en_asset.file.name}')
                    existing_en_asset.file.delete(save=False)
                
                audio_asset_en, created = AudioAsset.objects.get_or_create(
                    word=word,
                    kind=AudioKind.EN,
                    defaults={
                        'voice': 'alloy',
                        'model': 'gpt-4o-mini-tts',
                        'format': 'mp3',
                        'size_bytes': service.get_file_size(en_audio_path)
                    }
                )
                
                # Оновлюємо розмір файлу
                audio_asset_en.size_bytes = service.get_file_size(en_audio_path)
                audio_asset_en.voice = 'alloy'
                audio_asset_en.model = 'gpt-4o-mini-tts'
                audio_asset_en.format = 'mp3'
                
                # Зберігаємо новий файл
                logger.info(f'   💾 Saving new English audio file: {word.en_norm}_en.mp3')
                audio_asset_en.file.save(
                    f"{word.en_norm}_en.mp3",
                    File(f),
                    save=True
                )
                logger.info(f'   ✅ English audio file saved: {audio_asset_en.file.name}')
            
            # Clean up temp file
            os.unlink(en_audio_path)
            
        except Exception as e:
            tts_job.status = TTSJobStatus.FAILED
            tts_job.error = f"English audio generation failed: {str(e)}"
            tts_job.finished_at = timezone.now()
            tts_job.save()
            word.status = WordStatus.FAILED
            word.save()
            return
        
        # Generate audio for Ukrainian
        try:
            logger.info(f'   🎤 Generating Ukrainian audio for: {word.uk_text}')
            logger.info(f'   📝 Text length: {len(word.uk_text)}, text bytes: {word.uk_text.encode("utf-8")}')
            
            # Перевіряємо, чи текст не порожній і не містить тільки пробіли
            uk_text_clean = word.uk_text.strip()
            if not uk_text_clean:
                raise Exception("Ukrainian text is empty or contains only whitespace")
            
            # Для української мови використовуємо gpt-4o-mini-tts для кращої якості
            # Використовуємо alloy голос (генерує більший файл і кращу якість для української)
            # Додаємо instructions для чистої української вимови без акценту
            uk_instructions = 'Говори чисто, українською мовою, без акценту, нормальним темпом, з правильною вимовою.'
            try:
                uk_audio_path = service.generate_audio(
                    text=uk_text_clean,
                    voice='alloy',  # Використовуємо alloy для кращої якості української мови
                    model='gpt-4o-mini-tts',  # Нова модель для кращої якості української мови
                    format='mp3',
                    instructions=uk_instructions
                )
                logger.info(f'   ✅ Ukrainian audio generated with alloy voice, gpt-4o-mini-tts and instructions: {uk_audio_path}')
            except Exception as e:
                logger.warning(f'   ⚠️ Failed with alloy voice, trying echo: {e}')
                # Якщо не вдалося з alloy, пробуємо з echo як fallback
                uk_audio_path = service.generate_audio(
                    text=uk_text_clean,
                    voice='echo',
                    model='gpt-4o-mini-tts',  # Нова модель для кращої якості
                    format='mp3',
                    instructions=uk_instructions
                )
                logger.info(f'   ✅ Ukrainian audio generated with echo voice, gpt-4o-mini-tts and instructions: {uk_audio_path}')
            logger.info(f'   ✅ Ukrainian audio generated: {uk_audio_path}')
            
            # Перевіряємо розмір файлу
            file_size = service.get_file_size(uk_audio_path)
            logger.info(f'   📦 Generated file size: {file_size} bytes')
            if file_size < 100:
                logger.warning(f'   ⚠️ File size is very small ({file_size} bytes), might be corrupted')
            
            # Create AudioAsset for Ukrainian
            with open(uk_audio_path, 'rb') as f:
                # Завжди видаляємо старий файл перед збереженням нового
                existing_uk_asset = AudioAsset.objects.filter(word=word, kind=AudioKind.UK).first()
                if existing_uk_asset and existing_uk_asset.file:
                    logger.info(f'   🗑️ Deleting old Ukrainian audio file: {existing_uk_asset.file.name}')
                    existing_uk_asset.file.delete(save=False)
                
                audio_asset_uk, created = AudioAsset.objects.get_or_create(
                    word=word,
                    kind=AudioKind.UK,
                    defaults={
                        'voice': 'alloy',  # Використовуємо alloy для кращої якості української
                        'model': 'gpt-4o-mini-tts',
                        'format': 'mp3',
                        'size_bytes': service.get_file_size(uk_audio_path)
                    }
                )
                
                # Оновлюємо розмір файлу та параметри
                audio_asset_uk.size_bytes = service.get_file_size(uk_audio_path)
                audio_asset_uk.voice = 'alloy'  # Зберігаємо використаний голос
                audio_asset_uk.model = 'gpt-4o-mini-tts'
                audio_asset_uk.format = 'mp3'
                
                # Зберігаємо новий файл
                logger.info(f'   💾 Saving new Ukrainian audio file: {word.en_norm}_uk.mp3')
                audio_asset_uk.file.save(
                    f"{word.en_norm}_uk.mp3",
                    File(f),
                    save=True
                )
                logger.info(f'   ✅ Ukrainian audio file saved: {audio_asset_uk.file.name}')
            
            # Clean up temp file
            os.unlink(uk_audio_path)
            
        except Exception as e:
            tts_job.status = TTSJobStatus.FAILED
            tts_job.error = f"Ukrainian audio generation failed: {str(e)}"
            tts_job.finished_at = timezone.now()
            tts_job.save()
            word.status = WordStatus.FAILED
            word.save()
            return
        
        # Success
        logger.info(f'   ✅ All audio generated successfully for word {word_id}')
        tts_job.status = TTSJobStatus.DONE
        tts_job.finished_at = timezone.now()
        tts_job.save()
        logger.info(f'   ✅ TTSJob status updated to DONE')
        
        word.status = WordStatus.READY
        word.save()
        logger.info(f'   ✅ Word {word_id} status updated to READY')
        logger.info(f'   ✅ Final word state: en_text={word.en_text}, uk_text={word.uk_text}, status={word.status}')
        
    except Word.DoesNotExist:
        logger.warning(f'   ⚠️ Word {word_id} does not exist, skipping')
        pass
    except Exception as e:
        logger.error(f'   ❌ Unexpected error in task for word {word_id}: {e}', exc_info=True)
        # Unexpected error
        try:
            word = Word.objects.get(id=word_id)
            word.status = WordStatus.FAILED
            word.save()
            
            tts_job = TTSJob.objects.filter(word=word).order_by('-created_at').first()
            if tts_job:
                tts_job.status = TTSJobStatus.FAILED
                tts_job.error = f"Unexpected error: {str(e)}"
                tts_job.finished_at = timezone.now()
                tts_job.save()
        except Exception as save_error:
            logger.error(f'   ❌ Error saving failed status: {save_error}')


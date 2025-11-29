import os
import tempfile
from django.conf import settings
from openai import OpenAI
from .models import AudioKind


class OpenAITTSService:
    """Service for OpenAI TTS API integration"""

    def __init__(self):
        api_key = settings.OPENAI_API_KEY
        if not api_key:
            raise ValueError("OPENAI_API_KEY is not set in settings")
        # Створюємо клієнт без додаткових параметрів
        self.client = OpenAI(api_key=api_key)

    def translate_text(self, text, target_language='ukrainian'):
        """
        Translate text using OpenAI GPT with improved prompts for better quality
        """
        try:
            # Покращений промпт для кращої якості перекладу
            system_prompt = """Ти професійний перекладач з англійської на українську мову. 
Твоє завдання - надати точний, природний переклад одного англійського слова або короткого виразу.

ВАЖЛИВО:
1. Перекладай ТІЛЬКИ на українську мову
2. Для слів використовуй найпоширеніший переклад (не архаїчний)
3. Якщо слово має кілька значень - вибери найчастіше вживане
4. Повертай ТІЛЬКИ переклад, без пояснень, без лапок, без додаткового тексту
5. Якщо це слово - поверни одне слово, якщо фраза - короткий переклад
6. Переконайся, що переклад коректний і зрозумілий

Приклад:
- "hello" → "привіт"
- "book" → "книга"
- "water" → "вода"

Поверни ТІЛЬКИ переклад, нічого більше."""

            user_prompt = f"Переклади на українську мову: {text}"

            response = self.client.chat.completions.create(
                model="gpt-4o",  # Використовуємо більш потужну модель для кращої якості
                messages=[
                    {
                        "role": "system",
                        "content": system_prompt
                    },
                    {
                        "role": "user",
                        "content": user_prompt
                    }
                ],
                temperature=0.1,  # Знижуємо температуру для більш точних перекладів
                max_tokens=100
            )
            
            translation = response.choices[0].message.content.strip()
            
            # Очищаємо від можливих лапок та зайвих символів
            translation = translation.strip('"\'«»„“')
            translation = translation.strip()
            
            # Валідація: перевіряємо, що переклад не порожній
            if not translation or len(translation) == 0:
                raise Exception("Translation is empty")
            
            # Валідація: перевіряємо, що переклад не дорівнює оригіналу
            if translation.strip().lower() == text.strip().lower():
                raise Exception(f"Translation equals original text: {translation}")
            
            return translation
        except Exception as e:
            raise Exception(f"Translation failed: {str(e)}")

    def generate_audio(self, text, voice='alloy', model='gpt-4o-mini-tts', format='mp3', instructions=None):
        """
        Generate audio using OpenAI TTS API
        Uses gpt-4o-mini-tts model by default for better quality (available from 2025)
        
        Args:
            text: Text to convert to speech
            voice: Voice to use (alloy, echo, fable, onyx, nova, shimmer)
            model: TTS model to use
            format: Audio format (mp3, opus, aac, flac)
            instructions: Optional instructions for pronunciation, tone, pace (for gpt-4o-mini-tts)
        
        Returns: file path to the generated audio file
        """
        try:
            params = {
                'model': model,
                'voice': voice,
                'input': text,
                'response_format': format
            }
            
            # Додаємо instructions тільки якщо вони вказані та модель підтримує їх
            if instructions and model == 'gpt-4o-mini-tts':
                params['instructions'] = instructions
            
            response = self.client.audio.speech.create(**params)

            # Save to temporary file
            with tempfile.NamedTemporaryFile(delete=False, suffix=f'.{format}') as tmp_file:
                for chunk in response.iter_bytes():
                    tmp_file.write(chunk)
                tmp_file_path = tmp_file.name

            return tmp_file_path
        except Exception as e:
            raise Exception(f"Audio generation failed: {str(e)}")

    def get_file_size(self, file_path):
        """Get file size in bytes"""
        return os.path.getsize(file_path)


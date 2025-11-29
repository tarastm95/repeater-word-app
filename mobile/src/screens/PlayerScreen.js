import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { Card, Text, Button, Icon, Input } from '@ui-kitten/components';
import { YStack, XStack } from 'tamagui';
import { Audio } from 'expo-av';

const PlayerScreen = ({ route }) => {
  const { queue, delay: initialDelay = 2, autoPlay: initialAutoPlay = false } = route.params || {};
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState(null);
  const [playingEn, setPlayingEn] = useState(false);
  const [delay, setDelay] = useState(initialDelay);
  const [autoPlay, setAutoPlay] = useState(initialAutoPlay);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const autoPlayRef = useRef(null);
  const delayTimeoutRef = useRef(null);
  const isAutoPlayingRef = useRef(false); // Ref для перевірки актуального стану в setTimeout

  // Налаштування Audio для фонового відтворення
  useEffect(() => {
    const setupAudio = async () => {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: true, // Дозволяє відтворення в фоні
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
        console.log('✅ Audio mode configured for background playback');
      } catch (error) {
        console.error('❌ Error setting audio mode:', error);
      }
    };
    setupAudio();
    
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
      if (autoPlayRef.current) {
        clearTimeout(autoPlayRef.current);
      }
      if (delayTimeoutRef.current) {
        clearTimeout(delayTimeoutRef.current);
      }
    };
  }, [sound]);

  // Синхронізуємо ref зі станом
  useEffect(() => {
    isAutoPlayingRef.current = isAutoPlaying;
  }, [isAutoPlaying]);

  // Автоматичне відтворення
  useEffect(() => {
    if (autoPlay && !isAutoPlaying && !isPaused && queue && queue.length > 0) {
      setIsAutoPlaying(true);
      isAutoPlayingRef.current = true;
      isAutoPlayingRef.current = true;
      playNextInSequence();
    } else if (!autoPlay && isAutoPlaying) {
      setIsAutoPlaying(false);
      isAutoPlayingRef.current = false;
      isAutoPlayingRef.current = false;
      if (autoPlayRef.current) {
        clearTimeout(autoPlayRef.current);
        autoPlayRef.current = null;
      }
      if (delayTimeoutRef.current) {
        clearTimeout(delayTimeoutRef.current);
        delayTimeoutRef.current = null;
      }
      stopAudio();
    }
  }, [autoPlay, queue, isPaused]);

  const playNextInSequence = async () => {
    if (!autoPlay || isPaused || !queue || queue.length === 0) {
      console.log('⚠️ playNextInSequence: Stopping - autoPlay=', autoPlay, 'isPaused=', isPaused);
      setIsAutoPlaying(false);
      isAutoPlayingRef.current = false;
      return;
    }

    const current = queue[currentIndex];
    if (!current) {
      console.log('⚠️ playNextInSequence: No current word at index', currentIndex);
      return;
    }

    console.log('🎵 playNextInSequence: Playing word at index', currentIndex, 'en_url=', !!current?.audio?.en_url, 'uk_url=', !!current?.audio?.uk_url);

    // Спочатку англійська
    if (current?.audio?.en_url) {
      await playAudio(current.audio.en_url, true);
    } else if (current?.audio?.uk_url) {
      // Якщо немає англійської, відтворюємо українську
      await playAudio(current.audio.uk_url, false);
    } else {
      // Немає аудіо - переходимо до наступного слова після затримки
      console.log('⏭️ No audio available, skipping to next word');
      if (delayTimeoutRef.current) {
        clearTimeout(delayTimeoutRef.current);
      }
      delayTimeoutRef.current = setTimeout(() => {
        if (autoPlay && isAutoPlaying && !isPaused) {
          const nextIndex = currentIndex < queue.length - 1 ? currentIndex + 1 : 0;
          console.log('➡️ Moving to next word: index', currentIndex, '->', nextIndex);
          setCurrentIndex(nextIndex);
        }
      }, delay * 1000);
    }
  };

  const playAudio = async (url, isEnglish) => {
    if (!url) {
      if (autoPlay) {
        // Пропускаємо, якщо автоматичне відтворення
        playNextInSequence();
      } else {
        Alert.alert('Помилка', 'Аудіо файл недоступний');
      }
      return;
    }

    try {
      if (sound) {
        await sound.unloadAsync();
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: url },
        { shouldPlay: true }
      );

      setSound(newSound);
      setIsPlaying(true);
      setPlayingEn(isEnglish);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          console.log('✅ Audio finished: isEnglish=', isEnglish, 'autoPlay=', autoPlay);
          setIsPlaying(false);
          if (!autoPlay) {
            setPlayingEn(false);
          } else {
            // Автоматичне відтворення - переходимо до наступного кроку
            // Використовуємо setTimeout, щоб уникнути проблем з оновленням стану
            setTimeout(() => {
              handleAutoPlayNext(isEnglish);
            }, 100);
          }
        }
      });
    } catch (error) {
      console.error('Error playing audio:', error);
      if (!autoPlay) {
        Alert.alert('Помилка', 'Не вдалося відтворити аудіо');
      } else {
        // Пропускаємо помилку і переходимо далі
        handleAutoPlayNext(isEnglish);
      }
    }
  };

  const handleAutoPlayNext = async (wasEnglish) => {
    if (!autoPlay || isPaused) {
      console.log('⚠️ handleAutoPlayNext: autoPlay=', autoPlay, 'isPaused=', isPaused);
      return;
    }

    const current = queue[currentIndex];
    console.log('🔄 handleAutoPlayNext: wasEnglish=', wasEnglish, 'currentIndex=', currentIndex, 'queue.length=', queue.length);
    
    if (wasEnglish && current?.audio?.uk_url) {
      // Після англійської - відтворюємо українську
      console.log('📢 Playing Ukrainian after English');
      autoPlayRef.current = setTimeout(() => {
        if (autoPlay && !isPaused) {
          playAudio(current.audio.uk_url, false);
        }
      }, 500);
    } else {
      // Після української - затримка, потім наступне слово
      console.log('⏳ Delay before next word:', delay, 'seconds');
      // Очищаємо попередній таймер затримки
      if (delayTimeoutRef.current) {
        clearTimeout(delayTimeoutRef.current);
        delayTimeoutRef.current = null;
      }
      delayTimeoutRef.current = setTimeout(() => {
        // Використовуємо ref для перевірки актуального стану
        if (autoPlay && isAutoPlayingRef.current && !isPaused) {
          // Продовжуємо автоматичне відтворення
          setCurrentIndex((prevIndex) => {
            const nextIndex = prevIndex < queue.length - 1 ? prevIndex + 1 : 0;
            console.log('➡️ Moving to next word: index', prevIndex, '->', nextIndex);
            return nextIndex;
          });
          // useEffect автоматично викличе playNextInSequence при зміні currentIndex
        } else {
          console.log('⏹️ Stopping auto-play: autoPlay=', autoPlay, 'isAutoPlaying=', isAutoPlayingRef.current, 'isPaused=', isPaused);
          setIsAutoPlaying(false);
      isAutoPlayingRef.current = false;
          isAutoPlayingRef.current = false;
          setIsPlaying(false);
        }
      }, delay * 1000);
    }
  };

  const stopAudio = async () => {
    if (sound) {
      await sound.unloadAsync();
      setSound(null);
      setIsPlaying(false);
      setPlayingEn(false);
    }
  };

  const pauseAudio = async () => {
    if (sound && isPlaying) {
      try {
        await sound.pauseAsync();
        setIsPlaying(false);
        setIsPaused(true);
        // Зупиняємо таймери автоматичного відтворення
        if (autoPlayRef.current) {
          clearTimeout(autoPlayRef.current);
          autoPlayRef.current = null;
        }
        if (delayTimeoutRef.current) {
          clearTimeout(delayTimeoutRef.current);
          delayTimeoutRef.current = null;
        }
      } catch (error) {
        console.error('Error pausing audio:', error);
      }
    } else if (autoPlay && isAutoPlaying) {
      // Пауза автоматичного відтворення (навіть якщо аудіо не грає зараз)
      setIsPaused(true);
      setIsAutoPlaying(false);
      isAutoPlayingRef.current = false;
      // Зупиняємо таймери
      if (autoPlayRef.current) {
        clearTimeout(autoPlayRef.current);
        autoPlayRef.current = null;
      }
      if (delayTimeoutRef.current) {
        clearTimeout(delayTimeoutRef.current);
        delayTimeoutRef.current = null;
      }
      // Зупиняємо поточне аудіо, якщо воно грає
      if (sound) {
        try {
          await sound.pauseAsync();
          setIsPlaying(false);
        } catch (error) {
          console.error('Error pausing sound:', error);
        }
      }
    }
  };

  const resumeAudio = async () => {
    if (sound && isPaused) {
      try {
        // Перевіряємо, чи звук завантажений
        const status = await sound.getStatusAsync();
        if (status.isLoaded) {
          await sound.playAsync();
          setIsPlaying(true);
          setIsPaused(false);
        } else {
          // Якщо звук не завантажений, починаємо відтворення з початку
          console.log('⚠️ Sound not loaded, starting playback from beginning');
          if (autoPlay) {
            // Якщо автоматичне відтворення, продовжуємо з наступного слова
            setIsPaused(false);
            setIsAutoPlaying(true);
            isAutoPlayingRef.current = true;
            playNextInSequence();
          } else {
            // Якщо ручне відтворення, просто скидаємо паузу
            setIsPaused(false);
          }
        }
      } catch (error) {
        console.error('Error resuming audio:', error);
        // Якщо не вдалося продовжити звук, починаємо відтворення з початку
        if (autoPlay) {
          setIsPaused(false);
          setIsAutoPlaying(true);
          isAutoPlayingRef.current = true;
          playNextInSequence();
        } else {
          setIsPaused(false);
          Alert.alert('Помилка', 'Не вдалося продовжити відтворення');
        }
      }
    } else if (autoPlay && isPaused) {
      // Продовження автоматичного відтворення
      setIsPaused(false);
      setIsAutoPlaying(true);
      isAutoPlayingRef.current = true;
      // Якщо є звук, спробуємо продовжити його
      if (sound) {
        try {
          const status = await sound.getStatusAsync();
          if (status.isLoaded) {
            await sound.playAsync();
            setIsPlaying(true);
          } else {
            // Якщо звук не завантажений, починаємо з наступного слова
            playNextInSequence();
          }
        } catch (error) {
          console.error('Error resuming audio:', error);
          // Якщо не вдалося продовжити звук, починаємо з наступного слова
          playNextInSequence();
        }
      } else {
        // Якщо немає звуку, починаємо з наступного слова
        // Переходимо до наступного слова перед відтворенням
        setCurrentIndex((prevIndex) => {
          const nextIndex = prevIndex < queue.length - 1 ? prevIndex + 1 : 0;
          console.log('➡️ Resume: moving to next word:', prevIndex, '->', nextIndex);
          return nextIndex;
        });
        // playNextInSequence буде викликано через useEffect при зміні currentIndex
      }
    }
  };

  const togglePause = async () => {
    if (isPaused) {
      await resumeAudio();
    } else {
      await pauseAudio();
    }
  };

  const repeatCurrentWord = async () => {
    // Зберігаємо стан автоматичного відтворення перед повторенням
    const wasAutoPlay = autoPlay;
    const wasAutoPlaying = isAutoPlaying;
    
    // Зупиняємо поточне аудіо, але залишаємо isPaused = true
    if (sound) {
      await sound.unloadAsync();
      setSound(null);
    }
    setIsPlaying(false);
    setPlayingEn(false);
    // НЕ встановлюємо setIsPaused(false) тут - залишаємо паузу активною
    
    const current = queue[currentIndex];
    if (!current) return;
    
    // Відтворюємо обидва слова: спочатку англійське, потім українське
    const playBothWords = async () => {
      // Спочатку англійське
      if (current?.audio?.en_url) {
        await new Promise((resolve) => {
          const playEn = async () => {
            try {
              if (sound) {
                await sound.unloadAsync();
              }
              const { sound: newSound } = await Audio.Sound.createAsync(
                { uri: current.audio.en_url },
                { shouldPlay: true }
              );
              setSound(newSound);
              setIsPlaying(true);
              setPlayingEn(true);
              
              newSound.setOnPlaybackStatusUpdate(async (status) => {
                if (status.didJustFinish) {
                  setIsPlaying(false);
                  await newSound.unloadAsync();
                  resolve();
                }
              });
            } catch (error) {
              console.error('Error playing English audio:', error);
              resolve();
            }
          };
          playEn();
        });
        
        // Невелика пауза між словами
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Потім українське
        if (current?.audio?.uk_url) {
          try {
            if (sound) {
              await sound.unloadAsync();
            }
            const { sound: newSound } = await Audio.Sound.createAsync(
              { uri: current.audio.uk_url },
              { shouldPlay: true }
            );
            setSound(newSound);
            setIsPlaying(true);
            setPlayingEn(false);
            
            newSound.setOnPlaybackStatusUpdate(async (status) => {
              if (status.didJustFinish) {
                setIsPlaying(false);
                setPlayingEn(false);
                await newSound.unloadAsync();
                setSound(null); // Очищаємо посилання на звук
                // Після завершення повторення, якщо було автоматичне відтворення, встановлюємо паузу
                // щоб користувач міг натиснути "Продовжити" і відтворення продовжилося з наступного слова
                if (wasAutoPlay && wasAutoPlaying) {
                  setIsPaused(true);
                  setIsAutoPlaying(false);
                  isAutoPlayingRef.current = false;
                  // НЕ переходимо до наступного слова зараз - це буде зроблено при натисканні "Продовжити"
                  // Залишаємося на поточному слові, щоб користувач міг бачити, яке слово було повторено
                }
              }
            });
          } catch (error) {
            console.error('Error playing Ukrainian audio:', error);
            setIsPlaying(false);
            setPlayingEn(false);
            setSound(null); // Очищаємо посилання на звук
            // Після помилки, якщо було автоматичне відтворення, встановлюємо паузу
            if (wasAutoPlay && wasAutoPlaying) {
              setIsPaused(true);
              setIsAutoPlaying(false);
              isAutoPlayingRef.current = false;
              // НЕ переходимо до наступного слова зараз
            }
          }
        }
      } else if (current?.audio?.uk_url) {
        // Якщо немає англійського, відтворюємо тільки українське
        try {
          if (sound) {
            await sound.unloadAsync();
          }
          const { sound: newSound } = await Audio.Sound.createAsync(
            { uri: current.audio.uk_url },
            { shouldPlay: true }
          );
          setSound(newSound);
          setIsPlaying(true);
          setPlayingEn(false);
          
          newSound.setOnPlaybackStatusUpdate(async (status) => {
            if (status.didJustFinish) {
              setIsPlaying(false);
              setPlayingEn(false);
              await newSound.unloadAsync();
              setSound(null); // Очищаємо посилання на звук
              // Після завершення повторення, якщо було автоматичне відтворення, встановлюємо паузу
              // щоб користувач міг натиснути "Продовжити" і відтворення продовжилося з наступного слова
              if (wasAutoPlay && wasAutoPlaying) {
                setIsPaused(true);
                setIsAutoPlaying(false);
                isAutoPlayingRef.current = false;
                // НЕ переходимо до наступного слова зараз - це буде зроблено при натисканні "Продовжити"
              }
            }
          });
        } catch (error) {
          console.error('Error playing Ukrainian audio (only):', error);
          setIsPlaying(false);
          setPlayingEn(false);
          setSound(null); // Очищаємо посилання на звук
          // Після помилки, якщо було автоматичне відтворення, встановлюємо паузу
          if (wasAutoPlay && wasAutoPlaying) {
            setIsPaused(true);
            setIsAutoPlaying(false);
            isAutoPlayingRef.current = false;
            // НЕ переходимо до наступного слова зараз
          }
        }
      }
    };
    
    // Запускаємо відтворення обох слів
    playBothWords();
  };

  const playEnglish = () => {
    const current = queue[currentIndex];
    if (current?.audio?.en_url) {
      playAudio(current.audio.en_url, true);
    }
  };

  const playUkrainian = () => {
    const current = queue[currentIndex];
    if (current?.audio?.uk_url) {
      playAudio(current.audio.uk_url, false);
    }
  };

  const nextWord = () => {
    stopAudio();
    if (currentIndex < queue.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (autoPlay) {
      // Циклічне відтворення
      setCurrentIndex(0);
    }
  };

  const prevWord = () => {
    stopAudio();
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else if (autoPlay) {
      // Циклічне відтворення - перехід до останнього
      setCurrentIndex(queue.length - 1);
    }
  };

  // Оновлюємо автоматичне відтворення при зміні індексу
  useEffect(() => {
    if (autoPlay && isAutoPlaying && !isPaused && queue && queue.length > 0) {
      console.log('🔄 currentIndex changed to:', currentIndex, 'Starting next word');
      // Невелика затримка перед початком нового слова
      if (autoPlayRef.current) {
        clearTimeout(autoPlayRef.current);
      }
      autoPlayRef.current = setTimeout(() => {
        if (autoPlay && isAutoPlaying && !isPaused) {
          console.log('▶️ Starting playback for word at index:', currentIndex);
          playNextInSequence();
        }
      }, 300);
    }
    return () => {
      if (autoPlayRef.current) {
        clearTimeout(autoPlayRef.current);
        autoPlayRef.current = null;
      }
    };
  }, [currentIndex, autoPlay, isAutoPlaying, isPaused]);

  const current = queue[currentIndex];

  if (!current) {
    return (
      <YStack flex={1} justifyContent="center" alignItems="center" padding="$4">
        <Text category="h6">Немає слів для відтворення</Text>
      </YStack>
    );
  }

  return (
    <YStack flex={1} backgroundColor="$background" padding="$4" justifyContent="center">
      <Card style={styles.card} appearance="filled">
        <YStack space="$3" alignItems="center" padding="$4">
          <Text category="h1" style={styles.englishWord}>
            {current.word.en}
          </Text>
          <Text category="h4" appearance="hint" style={styles.ukrainianWord}>
            {current.word.uk}
          </Text>
          <Text category="c1" appearance="hint" style={styles.counter}>
            {currentIndex + 1} / {queue.length}
          </Text>
          {autoPlay && (
            <Text category="c1" status="success" style={styles.autoPlayIndicator}>
              🔄 Автоматичне відтворення
            </Text>
          )}
        </YStack>
      </Card>

      {/* Налаштування */}
      <Card style={styles.settingsCard} appearance="filled">
        <YStack space="$4" padding="$4">
          {/* Автоматичне відтворення */}
          <TouchableOpacity 
            activeOpacity={0.7}
            onPress={() => setAutoPlay(!autoPlay)}
            style={styles.toggleContainer}
          >
            <XStack space="$3" alignItems="center" flex={1}>
              <View style={styles.iconContainer}>
                <Icon 
                  name={autoPlay ? 'play-circle-outline' : 'pause-circle-outline'} 
                  style={[styles.toggleIcon, autoPlay && styles.toggleIconActive]}
                  fill={autoPlay ? '#22C55E' : '#94A3B8'}
                />
              </View>
              <YStack flex={1}>
                <Text category="s1" style={styles.toggleLabel}>
                  Автоматичне відтворення
                </Text>
                <Text category="c1" appearance="hint" style={styles.toggleHint}>
                  {autoPlay ? 'Увімкнено' : 'Вимкнено'}
                </Text>
              </YStack>
              <View style={[styles.toggleSwitch, autoPlay && styles.toggleSwitchActive]}>
                <View style={[styles.toggleThumb, autoPlay && styles.toggleThumbActive]} />
              </View>
            </XStack>
          </TouchableOpacity>

          {/* Затримка */}
          {autoPlay && (
            <View style={styles.delayContainer}>
              <XStack space="$3" alignItems="center" paddingTop="$2">
                <View style={styles.delayIconWrapper}>
                  <Icon name="clock-outline" style={styles.delayIcon} fill="#5B6BF8" />
                </View>
                <YStack flex={1}>
                  <Text category="s1" style={styles.delayLabel}>
                    Затримка (сек)
                  </Text>
                  <Text category="c1" appearance="hint" style={styles.delayHint}>
                    Час між словами
                  </Text>
                </YStack>
                <XStack space="$2" alignItems="center">
                  <Button
                    appearance="ghost"
                    status="basic"
                    size="small"
                    style={styles.delayButton}
                    onPress={() => {
                      const newDelay = Math.max(0, delay - 0.5);
                      setDelay(newDelay);
                    }}
                    disabled={delay <= 0}
                    accessoryLeft={(props) => <Icon {...props} name="minus-outline" />}
                  />
                  <View style={styles.delayValueContainer}>
                    <Text category="h6" style={styles.delayValue}>
                      {delay.toFixed(1)}
                    </Text>
                  </View>
                  <Button
                    appearance="ghost"
                    status="basic"
                    size="small"
                    style={styles.delayButton}
                    onPress={() => {
                      const newDelay = Math.min(60, delay + 0.5);
                      setDelay(newDelay);
                    }}
                    disabled={delay >= 60}
                    accessoryLeft={(props) => <Icon {...props} name="plus-outline" />}
                  />
                </XStack>
              </XStack>
            </View>
          )}
        </YStack>
      </Card>

      <YStack space="$3" marginBottom="$4">
        {!autoPlay && (
          <YStack space="$2">
            <Button
              size="large"
              onPress={playEnglish}
              disabled={isPlaying && playingEn}
              accessoryLeft={(props) => <Icon {...props} name="volume-up-outline" />}
              style={styles.button}
              appearance="filled"
            >
              Англійська
            </Button>
            <Button
              size="large"
              onPress={playUkrainian}
              disabled={isPlaying && !playingEn}
              accessoryLeft={(props) => <Icon {...props} name="volume-up-outline" />}
              style={styles.button}
              appearance="filled"
            >
              Українська
            </Button>
          </YStack>
        )}
        
        {/* Кнопки паузи/продовження та стоп - тільки під час автоматичного відтворення */}
        {autoPlay && (isPlaying || isPaused || isAutoPlaying) && (
          <XStack space="$3" justifyContent="center" flexWrap="wrap">
            <Button
              size="large"
              onPress={togglePause}
              accessoryLeft={(props) => <Icon {...props} name={isPaused ? "play-circle-outline" : "pause-circle-outline"} />}
              style={[styles.button, styles.pauseButton]}
              status={isPaused ? "success" : "warning"}
              appearance="filled"
            >
              {isPaused ? 'Продовжити' : 'Пауза'}
            </Button>
            {isPaused && (
              <Button
                size="large"
                onPress={repeatCurrentWord}
                accessoryLeft={(props) => <Icon {...props} name="refresh-outline" />}
                style={[styles.button, styles.repeatButton]}
                status="info"
                appearance="filled"
              >
                Повторити
              </Button>
            )}
            <Button
              size="large"
              onPress={stopAudio}
              accessoryLeft={(props) => <Icon {...props} name="stop-circle-outline" />}
              style={styles.button}
              appearance="outline"
            >
              Стоп
            </Button>
          </XStack>
        )}
        
        {/* Кнопка "Почати" для автоматичного відтворення */}
        {autoPlay && !isPlaying && !isPaused && !isAutoPlaying && (
          <Button
            size="large"
            onPress={() => {
              setIsAutoPlaying(true);
              isAutoPlayingRef.current = true;
              playNextInSequence();
            }}
            accessoryLeft={(props) => <Icon {...props} name="play-circle-outline" />}
            style={styles.button}
            appearance="filled"
            status="success"
          >
            Почати
          </Button>
        )}
      </YStack>

      <XStack space="$8" justifyContent="center" alignItems="center">
        <Button
          appearance="ghost"
          status="basic"
          accessoryLeft={(props) => <Icon {...props} name="arrow-back-outline" />}
          onPress={prevWord}
          disabled={autoPlay && currentIndex === 0 && queue.length === 1}
          size="large"
        />
        <Button
          appearance="ghost"
          status="basic"
          accessoryLeft={(props) => <Icon {...props} name="arrow-forward-outline" />}
          onPress={nextWord}
          disabled={autoPlay && currentIndex === queue.length - 1 && queue.length === 1}
          size="large"
        />
      </XStack>
    </YStack>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 16,
  },
  settingsCard: {
    marginBottom: 16,
    borderRadius: 16,
  },
  englishWord: {
    textAlign: 'center',
  },
  ukrainianWord: {
    textAlign: 'center',
  },
  counter: {
    marginTop: 4,
  },
  autoPlayIndicator: {
    marginTop: 4,
    fontWeight: 'bold',
  },
  delayInput: {
    width: 100,
  },
  delayInputText: {
    textAlign: 'center',
    fontWeight: '600',
  },
  button: {
    marginBottom: 4,
  },
  pauseButton: {
    minWidth: 150,
  },
  repeatButton: {
    minWidth: 150,
  },
  // Нові стилі для перемикача
  toggleContainer: {
    paddingVertical: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F4FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleIcon: {
    width: 24,
    height: 24,
  },
  toggleIconActive: {
    // Колір встановлюється через fill prop
  },
  toggleLabel: {
    fontWeight: '600',
    color: '#1A1A1A',
  },
  toggleHint: {
    marginTop: 2,
    fontSize: 12,
  },
  toggleSwitch: {
    width: 52,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
    padding: 2,
    justifyContent: 'center',
    transition: 'all 0.3s ease',
  },
  toggleSwitchActive: {
    backgroundColor: '#22C55E',
  },
  toggleThumb: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
    marginLeft: 0,
  },
  toggleThumbActive: {
    marginLeft: 20,
  },
  // Стилі для секції затримки
  delayContainer: {
    paddingTop: 12,
    paddingBottom: 4,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  delayIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F4FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  delayIcon: {
    width: 20,
    height: 20,
  },
  delayLabel: {
    fontWeight: '600',
    color: '#1A1A1A',
  },
  delayHint: {
    marginTop: 2,
    fontSize: 11,
  },
  delayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    minWidth: 36,
    paddingHorizontal: 0,
  },
  delayValueContainer: {
    minWidth: 60,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  delayValue: {
    color: '#5B6BF8',
    fontWeight: '700',
    fontSize: 18,
  },
});

export default PlayerScreen;


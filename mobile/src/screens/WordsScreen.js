import React, { useState, useEffect, useCallback } from 'react';
import { View, FlatList, StyleSheet, Alert, Platform } from 'react-native';
import { Input, Card, Text, Button, Icon, Menu, MenuItem, IndexPath } from '@ui-kitten/components';
import { YStack, XStack, Spacer } from 'tamagui';
import { Audio as ExpoAudio } from 'expo-av';
import { useFocusEffect } from '@react-navigation/native';
import { wordsAPI } from '../services/api';

const WordsScreen = ({ navigation }) => {
  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [playingWordId, setPlayingWordId] = useState(null);
  const [sound, setSound] = useState(null);
  const [audioElement, setAudioElement] = useState(null);
  const [menuVisibleMap, setMenuVisibleMap] = useState({});

  // Використовуємо useFocusEffect для оновлення при фокусі на екрані
  useFocusEffect(
    useCallback(() => {
      loadWords();
    }, [searchQuery])
  );

  // Автоматично оновлюємо список кожні 3 секунди, якщо є слова зі статусом PENDING
  useEffect(() => {
    const hasPendingWords = words.some(word => word.status === 'PENDING');
    if (!hasPendingWords) return;
    
    const interval = setInterval(() => {
      loadWords();
    }, 3000);
    
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);

  const loadWords = async () => {
    setLoading(true);
    try {
      const response = await wordsAPI.list({ search: searchQuery });
      const wordsData = response.data.results || response.data || [];
      
      // Логування для діагностики
      const wordsWithAudio = wordsData.filter(word => {
        const hasAudioAssets = word.audio_assets && Array.isArray(word.audio_assets) && 
          word.audio_assets.some(asset => 
            (asset.kind === 'UK' || asset.kind === 'EN') && asset.file_url
          );
        return hasAudioAssets || word.status === 'READY';
      });
      console.log(`📊 Loaded ${wordsData.length} words, ${wordsWithAudio.length} with audio`);
      
      setWords(wordsData);
    } catch (error) {
      console.error('Error loading words:', error);
      if (error.response?.status === 401) {
        // Автоматично перенаправить на логін через interceptor
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    loadWords();
  };

  const handleDeleteWord = async (wordId, wordText) => {
    const confirmMessage = `Видалити слово "${wordText}"?`;
    
    let confirmed = false;
    if (Platform.OS === 'web') {
      confirmed = window.confirm(confirmMessage);
    } else {
      confirmed = await new Promise((resolve) => {
        Alert.alert(
          'Видалити слово',
          confirmMessage,
          [
            { text: 'Скасувати', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Видалити', style: 'destructive', onPress: () => resolve(true) },
          ]
        );
      });
    }

    if (confirmed) {
      try {
        await wordsAPI.delete(wordId);
        loadWords();
        if (Platform.OS === 'web') {
          alert('Слово видалено');
        } else {
          Alert.alert('Успіх', 'Слово видалено');
        }
      } catch (error) {
        console.error('Error deleting word:', error);
        const errorMessage = error.response?.data?.error || 
                           error.response?.data?.detail || 
                           'Помилка при видаленні слова';
        if (Platform.OS === 'web') {
          alert(`Помилка: ${errorMessage}`);
        } else {
          Alert.alert('Помилка', errorMessage);
        }
      }
    }
  };

  const handleRegenerateTranslation = async (wordId, wordText) => {
    console.log('🔄 handleRegenerateTranslation called:', { wordId, wordText });
    
    let confirmed = false;
    if (Platform.OS === 'web') {
      confirmed = window.confirm(`Перегенерувати переклад та аудіо для слова "${wordText}"?`);
      console.log('🌐 Web confirmation result:', confirmed);
    } else {
      return new Promise((resolve) => {
        Alert.alert(
          'Регенерація перекладу',
          `Перегенерувати переклад та аудіо для слова "${wordText}"?`,
          [
            { text: 'Скасувати', style: 'cancel', onPress: () => resolve() },
            {
              text: 'Так',
              onPress: async () => {
                confirmed = true;
                await performRegeneration(wordId);
                resolve();
              },
            },
          ]
        );
      });
    }
    
    if (confirmed) {
      await performRegeneration(wordId);
    }
  };

  const performRegeneration = async (wordId) => {
    console.log('✅ User confirmed regeneration for word:', wordId);
    try {
      console.log('📡 Calling API regenerateTranslation...');
      const response = await wordsAPI.regenerateTranslation(wordId);
      console.log('✅ API response:', response.data);
      
      if (Platform.OS === 'web') {
        alert('Переклад та аудіо перегенеруються. Це може зайняти кілька секунд.');
      } else {
        Alert.alert('Успіх', 'Переклад та аудіо перегенеруються. Це може зайняти кілька секунд.');
      }
      
      setTimeout(() => {
        console.log('🔄 Starting status check interval...');
        loadWords();
        
        const checkInterval = setInterval(async () => {
          try {
            console.log('🔍 Checking word status...');
            const response = await wordsAPI.get(wordId);
            const word = response.data;
            console.log('📊 Word status:', { id: word.id, status: word.status, uk_text: word.uk_text });
            
            if (word.status === 'READY' || word.status === 'FAILED') {
              console.log('✅ Regeneration finished with status:', word.status);
              clearInterval(checkInterval);
              loadWords();
            } else {
              console.log('⏳ Still processing, status:', word.status);
              loadWords();
            }
          } catch (error) {
            console.error('❌ Error checking word status:', error);
            clearInterval(checkInterval);
          }
        }, 2000);
        
        setTimeout(() => {
          console.log('⏰ Status check timeout reached');
          clearInterval(checkInterval);
        }, 30000);
      }, 2000);
    } catch (error) {
      console.error('❌ Error regenerating translation:', error);
      const errorMessage = `Не вдалося перегенерувати переклад: ${error.message}`;
      if (Platform.OS === 'web') {
        alert(errorMessage);
      } else {
        Alert.alert('Помилка', errorMessage);
      }
    }
  };

  const handlePlayTranslation = async (word) => {
    console.log('🎵 handlePlayTranslation called for word:', word.id, word.en_text);
    
    if (playingWordId === word.id) {
      console.log('⏹️ Already playing this word, stopping...');
      await handleStopAudio();
      return;
    }

    console.log('🛑 Stopping previous audio...');
    await handleStopAudio();

    try {
      console.log('📡 Fetching audio files for word:', word.id);
      const audioResponse = await wordsAPI.getAudio(word.id);
      const audioAssets = audioResponse.data || [];
      console.log('📦 Received audio assets:', audioAssets.length, audioAssets);
      
      const enAudio = audioAssets.find(asset => asset.kind === 'EN');
      const ukAudio = audioAssets.find(asset => asset.kind === 'UK');
      
      console.log('🔍 Found audio files:', {
        enAudio: enAudio ? { kind: enAudio.kind, file_url: enAudio.file_url } : null,
        ukAudio: ukAudio ? { kind: ukAudio.kind, file_url: ukAudio.file_url } : null
      });
      
      if (!enAudio || !enAudio.file_url) {
        console.error('❌ English audio not found or missing file_url');
        Alert.alert('Помилка', 'Аудіо англійського слова недоступне');
        return;
      }
      
      if (!ukAudio || !ukAudio.file_url) {
        console.error('❌ Ukrainian audio not found or missing file_url');
        Alert.alert('Помилка', 'Аудіо перекладу недоступне');
        return;
      }

      console.log('✅ Both audio files found, setting playingWordId:', word.id);
      setPlayingWordId(word.id);
      
      const formatUrl = (url) => {
        let fullUrl = url;
        if (url && !url.startsWith('http')) {
          const baseUrl = 'http://localhost:8000';
          fullUrl = baseUrl + url;
        }
        const separator = fullUrl.includes('?') ? '&' : '?';
        return `${fullUrl}${separator}_t=${Date.now()}`;
      };
      
      const enAudioUrl = formatUrl(enAudio.file_url);
      const ukAudioUrl = formatUrl(ukAudio.file_url);
      
      if (Platform.OS === 'web') {
        console.log('🌐 Using web audio sequence');
        await playWebAudioSequence(enAudioUrl, ukAudioUrl, word.id);
      } else {
        console.log('📱 Using mobile audio sequence');
        await playMobileAudioSequence(enAudioUrl, ukAudioUrl, word.id);
      }
    } catch (error) {
      console.error('Error playing audio:', error);
      Alert.alert('Помилка', `Не вдалося відтворити аудіо: ${error.message}`);
      setPlayingWordId(null);
    }
  };

  const playWebAudioSequence = async (enUrl, ukUrl, wordId) => {
    console.log('🎬 playWebAudioSequence started:', { enUrl, ukUrl, wordId });
    
    const BrowserAudio = typeof window !== 'undefined' && window.Audio ? window.Audio : null;
    if (!BrowserAudio) {
      console.error('❌ Audio API not available');
      throw new Error('Audio API не доступний в браузері');
    }
    
    const playSingleAudio = (audioUrl, audioType) => {
      return new Promise((resolve, reject) => {
        console.log(`🔊 [${audioType}] Starting playback:`, audioUrl);
        
        const audio = new BrowserAudio(audioUrl);
        audio.volume = 1.0;
        audio.preload = 'auto';
        audio.crossOrigin = 'anonymous';
        
        let playbackFinished = false;
        let hasStartedPlaying = false;
        
        audio.onerror = (error) => {
          if (playbackFinished) {
            console.log(`✅ [${audioType}] Error after finished playback, ignoring`);
            return;
          }
          
          if (audio.error?.code === 4 || audio.error?.message?.includes('Empty src')) {
            console.log(`⚠️ [${audioType}] Empty src error, ignoring`);
            return;
          }
          
          console.error(`❌ [${audioType}] Audio error:`, error);
          reject(new Error(`Помилка відтворення ${audioType} аудіо: ${audio.error?.message || 'Невідома помилка'}`));
        };
        
        audio.onended = () => {
          playbackFinished = true;
          console.log(`✅ [${audioType}] Audio playback finished`);
          resolve();
        };
        
        console.log(`▶️ [${audioType}] Calling audio.play()...`);
        audio.play()
          .then(() => {
            console.log(`✅ [${audioType}] audio.play() succeeded`);
            hasStartedPlaying = true;
          })
          .catch((error) => {
            console.error(`❌ [${audioType}] Error in audio.play():`, error);
            if (!hasStartedPlaying) {
              reject(error);
            }
          });
        
        setAudioElement(audio);
      });
    };
    
    try {
      console.log('🎵 STEP 1: Playing English audio...');
      await playSingleAudio(enUrl, 'EN');
      console.log('✅ STEP 1 COMPLETE: English audio finished');
      
      console.log('🎵 STEP 2: Playing Ukrainian audio...');
      await playSingleAudio(ukUrl, 'UK');
      console.log('✅ STEP 2 COMPLETE: Ukrainian audio finished');
      
      console.log('🎉 Audio sequence completed successfully');
      setPlayingWordId(null);
      setAudioElement(null);
    } catch (error) {
      console.error('❌ Error in audio sequence:', error);
      setPlayingWordId(null);
      setAudioElement(null);
      Alert.alert('Помилка', `Не вдалося відтворити аудіо: ${error.message}`);
    }
  };
  
  const playMobileAudioSequence = async (enUrl, ukUrl, wordId) => {
    console.log('🎬 playMobileAudioSequence started:', { enUrl, ukUrl, wordId });
    
    await ExpoAudio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true, // Дозволяє відтворення в фоні
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });
    console.log('✅ Audio mode configured');
    
    const playSingleAudio = async (audioUrl, audioType) => {
      return new Promise(async (resolve, reject) => {
        try {
          console.log(`🔊 [${audioType}] Creating sound from URL:`, audioUrl);
          const { sound } = await ExpoAudio.Sound.createAsync(
            { uri: audioUrl },
            { shouldPlay: true, volume: 1.0 }
          );
          console.log(`✅ [${audioType}] Sound created, starting playback`);
          
          sound.setOnPlaybackStatusUpdate((status) => {
            if (status.didJustFinish) {
              console.log(`✅ [${audioType}] Playback finished`);
              sound.unloadAsync();
              resolve();
            }
          });
        } catch (error) {
          console.error(`❌ [${audioType}] Error:`, error);
          reject(error);
        }
      });
    };
    
    try {
      console.log('🎵 STEP 1: Playing English audio...');
      await playSingleAudio(enUrl, 'EN');
      console.log('✅ STEP 1 COMPLETE: English audio finished');
      
      console.log('🎵 STEP 2: Playing Ukrainian audio...');
      await playSingleAudio(ukUrl, 'UK');
      console.log('✅ STEP 2 COMPLETE: Ukrainian audio finished');
      
      console.log('🎉 Audio sequence completed successfully');
      setPlayingWordId(null);
      setSound(null);
    } catch (error) {
      console.error('❌ Error in audio sequence:', error);
      setPlayingWordId(null);
      setSound(null);
      Alert.alert('Помилка', `Не вдалося відтворити аудіо: ${error.message}`);
    }
  };

  const handleStopAudio = async () => {
    if (Platform.OS === 'web' && audioElement) {
      audioElement.pause();
      audioElement.currentTime = 0;
      setAudioElement(null);
      setPlayingWordId(null);
    } else if (sound) {
      await sound.unloadAsync();
      setSound(null);
      setPlayingWordId(null);
    }
  };

  useEffect(() => {
    return () => {
      if (Platform.OS === 'web' && audioElement) {
        audioElement.pause();
        audioElement.src = '';
      } else if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound, audioElement]);

  const toggleMenu = (wordId) => {
    setMenuVisibleMap(prev => ({
      ...prev,
      [wordId]: !prev[wordId]
    }));
  };

  const renderMenuAnchor = (item) => (
    <Button
      appearance="ghost"
      status="basic"
      accessoryRight={(props) => <Icon {...props} name="more-vertical" />}
      onPress={() => toggleMenu(item.id)}
      style={styles.menuButton}
    />
  );

  const renderWord = ({ item }) => {
    const menuVisible = menuVisibleMap[item.id] || false;
    const isPlaying = playingWordId === item.id;
    
    // Перевіряємо наявність аудіо: або є UK аудіо, або є EN аудіо, або статус READY
    // Важливо: перевіряємо як масив audio_assets, так і статус READY
    const hasAudioAssets = item.audio_assets && Array.isArray(item.audio_assets) && 
      item.audio_assets.length > 0 &&
      item.audio_assets.some(asset => 
        asset && (asset.kind === 'UK' || asset.kind === 'EN') && asset.file_url
      );
    const hasAudio = hasAudioAssets || item.status === 'READY';
    
    // Логування для діагностики (тільки для слів зі статусом READY без audio_assets)
    if (item.status === 'READY' && !hasAudioAssets) {
      console.log(`⚠️ Word ${item.id} (${item.en_text}) has READY status but no audio_assets:`, item.audio_assets);
    }

    const menuData = [
      {
        title: 'Перегенерувати переклад',
        icon: 'refresh-outline',
        onPress: () => {
          toggleMenu(item.id);
          handleRegenerateTranslation(item.id, item.en_text);
        },
      },
      {
        title: 'Видалити',
        icon: 'trash-2-outline',
        onPress: () => {
          toggleMenu(item.id);
          handleDeleteWord(item.id, item.en_text);
        },
        status: 'danger',
      },
    ];

    return (
      <Card style={styles.card} appearance="filled">
        <XStack space="$3" alignItems="center" padding="$3">
          <YStack flex={1} space="$1">
            <Text category="h6" onPress={() => navigation.navigate('WordDetail', { wordId: item.id })}>
              {item.en_text}
            </Text>
            <Text category="s1" appearance="hint" style={styles.translation}>
              {item.uk_text || 'Переклад генерується...'}
            </Text>
            <Text category="c1" appearance="hint" style={styles.status}>
              Статус: {item.status}
            </Text>
          </YStack>
          <XStack space="$2" alignItems="center">
            {hasAudio && (
              <Button
                appearance="ghost"
                status={isPlaying ? 'danger' : 'primary'}
                accessoryLeft={(props) => (
                  <Icon {...props} name={isPlaying ? 'stop-circle-outline' : 'headphones-outline'} />
                )}
                onPress={() => isPlaying ? handleStopAudio() : handlePlayTranslation(item)}
                size="small"
              />
            )}
            <Menu
              visible={menuVisible}
              anchor={renderMenuAnchor(item)}
              onBackdropPress={() => toggleMenu(item.id)}
              placement="bottom end"
            >
              {menuData.map((menuItem, index) => (
                <MenuItem
                  key={index}
                  title={menuItem.title}
                  accessoryLeft={(props) => <Icon {...props} name={menuItem.icon} />}
                  onPress={menuItem.onPress}
                  titleStyle={menuItem.status === 'danger' ? { color: '#FF3D71' } : undefined}
                />
              ))}
            </Menu>
          </XStack>
        </XStack>
      </Card>
    );
  };

  const renderFAB = () => (
    <Button
      style={styles.fab}
      status="primary"
      accessoryLeft={(props) => <Icon {...props} name="plus-outline" />}
      onPress={() => navigation.navigate('AddWord', { onWordAdded: loadWords })}
      size="large"
    />
  );

  const renderSearchIcon = (props) => (
    <Icon {...props} name="search-outline" />
  );

  return (
    <YStack flex={1} backgroundColor="$background" padding="$4">
      <Input
        placeholder="Пошук слів..."
        value={searchQuery}
        onChangeText={handleSearch}
        accessoryLeft={renderSearchIcon}
        style={styles.searchbar}
        size="large"
      />
      <FlatList
        data={words}
        renderItem={renderWord}
        keyExtractor={(item) => item.id.toString()}
        refreshing={loading}
        onRefresh={loadWords}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
      <View style={styles.fabContainer}>
        {renderFAB()}
      </View>
    </YStack>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  translation: {
    marginTop: 4,
  },
  status: {
    marginTop: 4,
  },
  searchbar: {
    marginBottom: 16,
  },
  menuButton: {
    width: 32,
    height: 32,
  },
  listContent: {
    paddingBottom: 80,
  },
  fabContainer: {
    position: 'absolute',
    right: 16,
    bottom: 16,
  },
  fab: {
    borderRadius: 28,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
});

export default WordsScreen;

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Alert, Platform } from 'react-native';
import { Input, Button, Text } from '@ui-kitten/components';
import { YStack } from 'tamagui';
import { wordsAPI } from '../services/api';

const AddWordScreen = ({ navigation, route }) => {
  // Отримуємо callback для оновлення списку слів
  const onWordAdded = route.params?.onWordAdded;
  const [enText, setEnText] = useState('');
  const [ukText, setUkText] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!enText.trim()) {
      Alert.alert('Помилка', 'Введіть англійське слово');
      return;
    }

    setLoading(true);
    try {
      // Перевіряємо, чи є кома у введенні - якщо так, додаємо кілька слів
      const words = enText.split(',').map(w => w.trim()).filter(w => w);
      
      if (words.length > 1) {
        // Додаємо кілька слів одночасно
        // Backend очікує { words: ["word1", "word2", ...] }
        const response = await wordsAPI.bulkCreate(words);
        
        // Показуємо повідомлення про успіх
        const createdCount = response.data?.created || words.length;
        const message = `Додано ${createdCount} ${createdCount === 1 ? 'слово' : createdCount < 5 ? 'слова' : 'слів'}.\n\nПереклад та аудіо генеруються автоматично.`;
        
        // Очищаємо форму
        setEnText('');
        setUkText('');
        setNotes('');
        
        // Викликаємо callback для оновлення списку ПЕРЕД навігацією
        if (onWordAdded) {
          onWordAdded();
          // Даємо час для оновлення списку перед навігацією
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        if (Platform.OS === 'web') {
          // Для веб - використовуємо window.alert
          window.alert(`✅ Успіх!\n\n${message}`);
          navigation.goBack();
        } else {
          // Для мобільних - стандартний Alert
          Alert.alert(
            '✅ Успіх!', 
            message,
            [{ 
              text: 'OK', 
              onPress: () => {
                navigation.goBack();
              }
            }]
          );
        }
      } else {
        // Додаємо одне слово
        await wordsAPI.create({
          en_text: enText.trim(),
          uk_text: ukText.trim() || undefined,
          notes: notes.trim() || undefined,
        });
        
        // Показуємо повідомлення про успіх
        const message = `Слово "${enText.trim()}" додано.\n\nПереклад та аудіо генеруються автоматично.`;
        
        // Викликаємо callback для оновлення списку ПЕРЕД навігацією
        if (onWordAdded) {
          onWordAdded();
          // Даємо час для оновлення списку перед навігацією
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        if (Platform.OS === 'web') {
          // Для веб - використовуємо window.alert
          window.alert(`✅ Успіх!\n\n${message}`);
          navigation.goBack();
        } else {
          // Для мобільних - стандартний Alert
          Alert.alert(
            '✅ Успіх!',
            message,
            [{ 
              text: 'OK', 
              onPress: () => navigation.goBack()
            }]
          );
        }
      }
    } catch (error) {
      console.error('Error creating word:', error);
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.detail || 
                          'Помилка при додаванні слова';
      Alert.alert('Помилка', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <YStack space="$4" padding="$4">
        <Input
          label="Англійське слово *"
          placeholder="Введіть англійське слово"
          caption="Можна ввести кілька слів через кому: apple, book, cat"
          value={enText}
          onChangeText={setEnText}
          size="large"
          style={styles.input}
          multiline={enText.includes(',')}
          textStyle={enText.includes(',') ? { minHeight: 80 } : undefined}
        />
        <Input
          label="Переклад (українською)"
          placeholder="Введіть переклад (необов'язково)"
          value={ukText}
          onChangeText={setUkText}
          size="large"
          style={styles.input}
        />
        <Input
          label="Примітки"
          placeholder="Введіть примітки (необов'язково)"
          value={notes}
          onChangeText={setNotes}
          multiline
          textStyle={{ minHeight: 80 }}
          size="large"
          style={styles.input}
        />
        <Button
          size="large"
          onPress={handleSubmit}
          disabled={loading}
          style={styles.button}
          appearance="filled"
        >
          {loading ? 'Збереження...' : 'Додати слово'}
        </Button>
        <YStack space="$2">
          <Text category="c1" appearance="hint" style={styles.hint}>
            * Якщо переклад не вказано, він буде згенерований автоматично
          </Text>
          {enText.includes(',') && (
            <Text category="c1" status="info" style={styles.bulkHint}>
              📝 Буде додано {enText.split(',').filter(w => w.trim()).length} слів
            </Text>
          )}
        </YStack>
      </YStack>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  input: {
    marginBottom: 8,
  },
  button: {
    marginTop: 8,
  },
  hint: {
    marginTop: 8,
    textAlign: 'center',
  },
  bulkHint: {
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '600',
  },
});

export default AddWordScreen;

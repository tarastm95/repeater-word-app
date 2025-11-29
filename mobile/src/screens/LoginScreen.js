import React, { useState } from 'react';
import { View, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Input, Button, Text, Card } from '@ui-kitten/components';
import { YStack } from 'tamagui';
import { authAPI } from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LoginScreen = ({ navigation, onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ username: '', password: '' });

  const handleLogin = async () => {
    // Очищаємо попередні помилки
    setError('');
    setFieldErrors({ username: '', password: '' });

    // Валідація полів
    const newFieldErrors = { username: '', password: '' };
    let hasErrors = false;

    if (!username.trim()) {
      newFieldErrors.username = 'Логін обов\'язковий';
      hasErrors = true;
    }

    if (!password.trim()) {
      newFieldErrors.password = 'Пароль обов\'язковий';
      hasErrors = true;
    }

    if (hasErrors) {
      setFieldErrors(newFieldErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.login(username.trim(), password);
      
      if (response.data && response.data.user) {
        await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
        await AsyncStorage.setItem('isLoggedIn', 'true');
        
        // Очищаємо помилки при успішному вході
        setError('');
        setFieldErrors({ username: '', password: '' });
        
        if (onLogin) {
          onLogin(response.data.user);
        }
      }
    } catch (error) {
      console.error('Login error:', error);
      console.error('Error response:', error.response?.data);
      
      // Визначаємо повідомлення про помилку
      let errorMessage = 'Помилка входу. Перевірте логін та пароль.';
      const responseData = error.response?.data;
      
      if (error.response) {
        // Помилка від сервера
        // DRF може повертати помилки в різних форматах:
        // 1. { "detail": "..." } - загальна помилка
        // 2. { "error": "..." } - помилка
        // 3. { "non_field_errors": ["..."] } - загальні помилки валідації
        // 4. { "username": ["..."], "password": ["..."] } - помилки полів
        // 5. Масив помилок: ["...", "..."]
        
        if (responseData) {
          // Спочатку перевіряємо помилки полів (username, password)
          const fieldErrorMessages = [];
          if (responseData.username && Array.isArray(responseData.username)) {
            fieldErrorMessages.push(...responseData.username);
            setFieldErrors(prev => ({ ...prev, username: responseData.username[0] }));
          } else if (responseData.username) {
            fieldErrorMessages.push(responseData.username);
            setFieldErrors(prev => ({ ...prev, username: responseData.username }));
          }
          
          if (responseData.password && Array.isArray(responseData.password)) {
            fieldErrorMessages.push(...responseData.password);
            setFieldErrors(prev => ({ ...prev, password: responseData.password[0] }));
          } else if (responseData.password) {
            fieldErrorMessages.push(responseData.password);
            setFieldErrors(prev => ({ ...prev, password: responseData.password }));
          }
          
          // Потім перевіряємо загальні помилки
          if (responseData.detail) {
            errorMessage = responseData.detail;
          } else if (responseData.error) {
            errorMessage = responseData.error;
          } else if (responseData.message) {
            errorMessage = responseData.message;
          } else if (responseData.non_field_errors) {
            // Загальні помилки валідації
            const nonFieldErrors = Array.isArray(responseData.non_field_errors) 
              ? responseData.non_field_errors 
              : [responseData.non_field_errors];
            errorMessage = nonFieldErrors.join(', ');
          } else if (fieldErrorMessages.length > 0) {
            // Якщо є помилки полів, але немає загальної помилки
            errorMessage = fieldErrorMessages.join(', ');
          } else if (Array.isArray(responseData)) {
            // Масив помилок
            errorMessage = responseData.join(', ');
          } else if (typeof responseData === 'string') {
            // Просто рядок
            errorMessage = responseData;
          } else if (typeof responseData === 'object') {
            // Об'єкт з помилками полів або іншими полями
            const errorMessages = [];
            
            // Збираємо помилки з усіх полів (крім тих, що вже оброблені)
            Object.keys(responseData).forEach(key => {
              if (key !== 'username' && key !== 'password') {
                const fieldErrors = responseData[key];
                if (Array.isArray(fieldErrors)) {
                  errorMessages.push(...fieldErrors);
                } else if (typeof fieldErrors === 'string') {
                  errorMessages.push(fieldErrors);
                } else if (typeof fieldErrors === 'object') {
                  errorMessages.push(JSON.stringify(fieldErrors));
                }
              }
            });
            
            if (errorMessages.length > 0) {
              errorMessage = errorMessages.join(', ');
            } else if (Object.keys(responseData).length > 0) {
              // Якщо не знайшли структуровані помилки, показуємо весь об'єкт
              errorMessage = JSON.stringify(responseData);
            } else {
              errorMessage = `Помилка ${error.response.status}: ${error.response.statusText}`;
            }
          } else {
            errorMessage = `Помилка ${error.response.status}: ${error.response.statusText}`;
          }
        } else {
          errorMessage = `Помилка ${error.response.status}: ${error.response.statusText}`;
        }
      } else if (error.request) {
        // Запит був зроблений, але відповіді не отримано
        errorMessage = 'Не вдалося підключитися до сервера. Перевірте підключення до інтернету.';
      } else {
        // Помилка при налаштуванні запиту
        errorMessage = error.message || 'Невідома помилка';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Очищаємо помилки при зміні полів
  const handleUsernameChange = (text) => {
    setUsername(text);
    if (fieldErrors.username) {
      setFieldErrors(prev => ({ ...prev, username: '' }));
    }
    if (error) {
      setError('');
    }
  };

  const handlePasswordChange = (text) => {
    setPassword(text);
    if (fieldErrors.password) {
      setFieldErrors(prev => ({ ...prev, password: '' }));
    }
    if (error) {
      setError('');
    }
  };

  const renderPasswordIcon = (props) => (
    <Button
      {...props}
      appearance="ghost"
      status="basic"
      accessoryRight={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
      onPress={() => setPasswordVisible(!passwordVisible)}
      style={{ width: 40, height: 40 }}
    />
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.gradientBackground} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <YStack space="$4" padding="$4" alignItems="center" justifyContent="center" flex={1}>
          <Card style={styles.card} appearance="filled">
            <YStack space="$6" padding="$4">
              <YStack alignItems="center" space="$2">
                <Text category="h1" style={styles.title}>
                  Learn English
                </Text>
                <Text category="s1" appearance="hint" style={styles.subtitle}>
                  Вхід до системи
                </Text>
              </YStack>

              <YStack space="$4">
                <YStack space="$2">
                  <Input
                    label="Логін"
                    placeholder="Введіть логін"
                    value={username}
                    onChangeText={handleUsernameChange}
                    autoCapitalize="none"
                    autoCorrect={false}
                    disabled={loading}
                    size="large"
                    style={styles.input}
                    status={fieldErrors.username ? 'danger' : 'basic'}
                    caption={fieldErrors.username || undefined}
                  />
                  {fieldErrors.username ? (
                    <Text category="c1" status="danger" style={styles.errorText}>
                      {fieldErrors.username}
                    </Text>
                  ) : null}
                </YStack>
                
                <YStack space="$2">
                  <Input
                    label="Пароль"
                    placeholder="Введіть пароль"
                    value={password}
                    onChangeText={handlePasswordChange}
                    secureTextEntry={!passwordVisible}
                    accessoryRight={renderPasswordIcon}
                    disabled={loading}
                    size="large"
                    style={styles.input}
                    status={fieldErrors.password ? 'danger' : 'basic'}
                    caption={fieldErrors.password || undefined}
                  />
                  {fieldErrors.password ? (
                    <Text category="c1" status="danger" style={styles.errorText}>
                      {fieldErrors.password}
                    </Text>
                  ) : null}
                </YStack>

                {error ? (
                  <YStack space="$1" padding="$2" style={styles.errorContainer}>
                    <Text category="s1" status="danger" style={styles.errorMessage}>
                      {error}
                    </Text>
                  </YStack>
                ) : null}

                <Button
                  size="large"
                  onPress={handleLogin}
                  disabled={loading}
                  style={styles.button}
                  appearance="filled"
                >
                  {loading ? 'Завантаження...' : 'Увійти'}
                </Button>
              </YStack>

              <Text category="c1" appearance="hint" style={styles.hint}>
                Використовуйте: admin / admin123
              </Text>
            </YStack>
          </Card>
        </YStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#5B6BF8',
    opacity: 0.95,
  },
  scrollContent: {
    flexGrow: 1,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  title: {
    fontWeight: '700',
    color: '#5B6BF8',
  },
  subtitle: {
    textAlign: 'center',
  },
  input: {
    marginBottom: 4,
  },
  button: {
    marginTop: 8,
  },
  hint: {
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 8,
  },
  errorContainer: {
    backgroundColor: '#FFF5F5',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF3D71',
  },
  errorMessage: {
    color: '#FF3D71',
    textAlign: 'center',
  },
  errorText: {
    marginTop: -8,
    marginLeft: 4,
  },
});

export default LoginScreen;

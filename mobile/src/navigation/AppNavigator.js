import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Icon, Spinner, Button } from '@ui-kitten/components';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { YStack } from 'tamagui';

// Screens
import LoginScreen from '../screens/LoginScreen';
import WordsScreen from '../screens/WordsScreen';
import AddWordScreen from '../screens/AddWordScreen';
import PlaylistsScreen from '../screens/PlaylistsScreen';
import AddPlaylistScreen from '../screens/AddPlaylistScreen';
import EditPlaylistScreen from '../screens/EditPlaylistScreen';
import PlaylistDetailScreen from '../screens/PlaylistDetailScreen';
import AddWordsToPlaylistScreen from '../screens/AddWordsToPlaylistScreen';
import PlayerScreen from '../screens/PlayerScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const WordsStack = ({ onLogout }) => {
  return (
  <Stack.Navigator>
    <Stack.Screen
      name="WordsList"
      component={WordsScreen}
      options={() => ({ 
        title: 'Слова',
        headerRight: () => (
          <TouchableOpacity
            onPress={async () => {
              if (onLogout) {
                await onLogout();
              }
            }}
            style={{ marginRight: 16, padding: 8 }}
          >
            <Icon
              name="log-out-outline"
              style={{ width: 24, height: 24, tintColor: '#5B6BF8' }}
            />
          </TouchableOpacity>
        ),
      })}
    />
    <Stack.Screen
      name="AddWord"
      component={AddWordScreen}
      options={{ title: 'Додати слово' }}
    />
  </Stack.Navigator>
  );
};

const PlaylistsStack = ({ onLogout }) => {
  return (
  <Stack.Navigator>
    <Stack.Screen
      name="PlaylistsList"
      component={PlaylistsScreen}
      options={() => ({ 
        title: 'Плейлисти',
        headerRight: () => (
          <TouchableOpacity
            onPress={async () => {
              if (onLogout) {
                await onLogout();
              }
            }}
            style={{ marginRight: 16, padding: 8 }}
          >
            <Icon
              name="log-out-outline"
              style={{ width: 24, height: 24, tintColor: '#5B6BF8' }}
            />
          </TouchableOpacity>
        ),
      })}
    />
      <Stack.Screen
        name="AddPlaylist"
        component={AddPlaylistScreen}
        options={{ title: 'Створити плейлист' }}
      />
      <Stack.Screen
        name="EditPlaylist"
        component={EditPlaylistScreen}
        options={{ title: 'Редагувати плейлист' }}
      />
      <Stack.Screen
        name="PlaylistDetail"
        component={PlaylistDetailScreen}
        options={{ title: 'Плейлист' }}
      />
    <Stack.Screen
      name="AddWordsToPlaylist"
      component={AddWordsToPlaylistScreen}
      options={{ title: 'Додати слова' }}
    />
    <Stack.Screen
      name="Player"
      component={PlayerScreen}
      options={{ title: 'Відтворення' }}
    />
  </Stack.Navigator>
  );
};

const AppNavigator = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const loggedIn = await AsyncStorage.getItem('isLoggedIn');
      const userData = await AsyncStorage.getItem('user');
      
      if (loggedIn === 'true' && userData) {
        setUser(JSON.parse(userData));
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
      setIsLoggedIn(false);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (userData) => {
    setUser(userData);
    setIsLoggedIn(true);
  };

  const handleLogout = async () => {
    try {
      await AsyncStorage.clear();
      setUser(null);
      setIsLoggedIn(false);
    } catch (error) {
      console.error('Error during logout:', error);
      // Все одно виходимо, навіть якщо є помилка
      setUser(null);
      setIsLoggedIn(false);
    }
  };

  if (loading) {
    return (
      <YStack flex={1} justifyContent="center" alignItems="center">
        <Spinner size="large" />
      </YStack>
    );
  }

  if (!isLoggedIn) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login">
            {(props) => <LoginScreen {...props} onLogin={handleLogin} />}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer>
      <Tab.Navigator>
        <Tab.Screen
          name="Words"
          options={{
            headerShown: false,
            tabBarIcon: ({ color, size }) => (
              <Icon name="book-outline" style={{ width: size, height: size, tintColor: color }} />
            ),
          }}
        >
          {() => <WordsStack onLogout={handleLogout} />}
        </Tab.Screen>
        <Tab.Screen
          name="Playlists"
          options={{
            headerShown: false,
            tabBarIcon: ({ color, size }) => (
              <Icon name="music-outline" style={{ width: size, height: size, tintColor: color }} />
            ),
          }}
        >
          {() => <PlaylistsStack onLogout={handleLogout} />}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;

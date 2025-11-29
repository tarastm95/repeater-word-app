import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as eva from '@eva-design/eva';
import { ApplicationProvider, IconRegistry } from '@ui-kitten/components';
import { EvaIconsPack } from '@ui-kitten/eva-icons';
import { TamaguiProvider } from 'tamagui';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import AppNavigator from './src/navigation/AppNavigator';

// Dynamic import для tamagui config щоб уникнути помилок на веб
let tamaguiConfig;
try {
  tamaguiConfig = require('./tamagui.config.js');
} catch (error) {
  console.warn('Tamagui config not available:', error);
  tamaguiConfig = null;
}

export default function App() {
  // Налаштування Audio для фонового відтворення при запуску додатку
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
        console.log('✅ Global audio mode configured for background playback');
      } catch (error) {
        console.error('❌ Error setting global audio mode:', error);
      }
    };
    setupAudio();
  }, []);

  const content = (
    <ApplicationProvider 
      {...eva.light}
      theme={eva.light}
      mapping={eva.mapping}
    >
      <SafeAreaProvider>
        <AppNavigator />
        <StatusBar style="auto" />
      </SafeAreaProvider>
    </ApplicationProvider>
  );

  return (
    <>
      <IconRegistry icons={EvaIconsPack} />
      {tamaguiConfig ? (
        <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
          {content}
        </TamaguiProvider>
      ) : (
        content
      )}
    </>
  );
}


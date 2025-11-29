import React, { useState, useEffect } from 'react';
import { FlatList, StyleSheet, Alert, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Card, Text, Button, Icon, Menu, MenuItem } from '@ui-kitten/components';
import { YStack, XStack } from 'tamagui';
import { View } from 'react-native';
import { playlistsAPI } from '../services/api';

const PlaylistsScreen = ({ navigation }) => {
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [menuVisibleMap, setMenuVisibleMap] = useState({});

  useEffect(() => {
    loadPlaylists();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadPlaylists();
    }, [])
  );

  const loadPlaylists = async () => {
    setLoading(true);
    try {
      const response = await playlistsAPI.list();
      setPlaylists(response.data.results || response.data);
    } catch (error) {
      console.error('Error loading playlists:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (playlist) => {
    const confirmMessage = `Видалити плейлист "${playlist.name}"?`;
    
    let confirmed = false;
    if (Platform.OS === 'web') {
      confirmed = window.confirm(confirmMessage);
    } else {
      return new Promise((resolve) => {
        Alert.alert(
          'Видалити плейлист',
          confirmMessage,
          [
            { text: 'Скасувати', style: 'cancel', onPress: () => resolve() },
            {
              text: 'Видалити',
              style: 'destructive',
              onPress: async () => {
                confirmed = true;
                await performDelete(playlist);
                resolve();
              },
            },
          ]
        );
      });
    }
    
    if (confirmed) {
      await performDelete(playlist);
    }
  };

  const performDelete = async (playlist) => {
    try {
      await playlistsAPI.delete(playlist.id);
      loadPlaylists();
      if (Platform.OS === 'web') {
        alert('Плейлист видалено');
      } else {
        Alert.alert('Успіх', 'Плейлист видалено');
      }
    } catch (error) {
      console.error('Error deleting playlist:', error);
      const errorMessage = error.response?.data?.detail || 
                          error.response?.data?.error || 
                          'Помилка при видаленні плейлиста';
      if (Platform.OS === 'web') {
        alert(`Помилка: ${errorMessage}`);
      } else {
        Alert.alert('Помилка', errorMessage);
      }
    }
  };

  const handleEdit = (playlist) => {
    navigation.navigate('EditPlaylist', { playlistId: playlist.id, playlist });
  };

  const toggleMenu = (playlistId) => {
    setMenuVisibleMap(prev => ({
      ...prev,
      [playlistId]: !prev[playlistId]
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

  const renderPlaylist = ({ item }) => {
    const menuVisible = menuVisibleMap[item.id] || false;
    
    const menuData = [
      {
        title: 'Редагувати',
        icon: 'edit-outline',
        onPress: () => {
          toggleMenu(item.id);
          handleEdit(item);
        },
      },
      {
        title: 'Видалити',
        icon: 'trash-2-outline',
        onPress: () => {
          toggleMenu(item.id);
          handleDelete(item);
        },
        status: 'danger',
      },
    ];

    return (
      <Card 
        style={styles.card} 
        appearance="filled"
        onPress={() => navigation.navigate('PlaylistDetail', { playlistId: item.id })}
      >
        <XStack space="$3" alignItems="center" padding="$3">
          <YStack flex={1} space="$1">
            <Text category="h6" onPress={() => navigation.navigate('PlaylistDetail', { playlistId: item.id })}>
              {item.name}
            </Text>
            <Text category="s1" appearance="hint" style={styles.description}>
              {item.description || 'Без опису'}
            </Text>
            <Text category="c1" appearance="hint" style={styles.count}>
              Слів: {item.items_count || 0}
            </Text>
          </YStack>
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
      </Card>
    );
  };

  const renderFAB = () => (
    <Button
      style={styles.fab}
      status="primary"
      accessoryLeft={(props) => <Icon {...props} name="plus-outline" />}
      onPress={() => navigation.navigate('AddPlaylist')}
      size="large"
    >
      Додати
    </Button>
  );

  return (
    <YStack flex={1} backgroundColor="$background" padding="$4">
      <FlatList
        data={playlists}
        renderItem={renderPlaylist}
        keyExtractor={(item) => item.id.toString()}
        refreshing={loading}
        onRefresh={loadPlaylists}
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
  description: {
    marginTop: 4,
  },
  count: {
    marginTop: 4,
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

export default PlaylistsScreen;

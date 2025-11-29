# 🐛 Виправлені помилки

## ❌ Помилка 1: Invalid hook call в WordsScreen

**Проблема:**
```javascript
const renderWord = ({ item }) => {
  const [menuVisible, setMenuVisible] = useState(false); // ❌ НЕПРАВИЛЬНО!
  // ...
}
```

**Причина:** Hooks можна викликати тільки на верхньому рівні компонента, а не всередині функції рендерингу.

**Виправлення:**
```javascript
// На верхньому рівні компонента
const [menuVisibleMap, setMenuVisibleMap] = useState({});

const toggleMenu = (wordId) => {
  setMenuVisibleMap(prev => ({
    ...prev,
    [wordId]: !prev[wordId]
  }));
};

const renderWord = ({ item }) => {
  const menuVisible = menuVisibleMap[item.id] || false;
  // ...
}
```

## ✅ Виправлено:

1. ✅ Винесено `useState` на верхній рівень компонента
2. ✅ Використано Map для зберігання стану меню для кожного слова
3. ✅ Додано функцію `toggleMenu` для управління станом

## 📝 Файли змінено:

- `mobile/src/screens/WordsScreen.js` - виправлено помилку з хуками

## 🎯 Результат:

Тепер меню для регенерації перекладу працює коректно без помилок React Hooks.


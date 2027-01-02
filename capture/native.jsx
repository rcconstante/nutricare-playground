import React from 'react';
import { View, Text } from 'react-native';
const query = new URLSearchParams(location.search);
const screen = query.get('screen'),
  tab = query.get('tab');
export const randomUUID = () => crypto.randomUUID();
export const useSafeAreaInsets = () => ({
  top: 0,
  bottom: 9,
  left: 0,
  right: 0,
});
export const SafeAreaView = View,
  useHeaderHeight = () => 0,
  useNavigation = () => navigation,
  useFocusEffect = () => {};
export const launchImageLibraryAsync = async () => ({
  canceled: false,
  assets: [{ uri: window.proof, type: 'image' }],
});
export default {
  getItem: async () =>
    query.has('missing')
      ? null
      : JSON.stringify({ name: 'Example Foundation', number: '09000000000' }),
};
const navigation = {
  replace: (name, params) => navigation.navigate(name, params),
  navigate: (name, params) => {
    window.lastNavigation = { name, params };
  },
  goBack: () => {
    window.didGoBack = true;
  },
};
export function NavigationContainer({ children }) {
  return children;
}
function Navigator({ children, initialRouteName, tabBar: Bar, screenOptions }) {
  const screens = React.Children.toArray(children).map((c) => c.props);
  const name = Bar
    ? tab
    : initialRouteName
      ? query.get('role')
        ? 'Workspace'
        : screen
      : screen;
  const item = screens.find((x) => x.name === name) || screens[0];
  const params = {
    role: query.get('role'),
    email: 'donor@example.com',
    fullName: 'Maria Santos',
    phone: '+639000000000',
    id: name === 'Announcement' ? 'delivery' : 'MS',
    mode: query.get('mode'),
    policy: query.get('mode'),
  };
  const route = { name: item.name, params };
  const props = { route, navigation };
  const opt = (o) => (typeof o === 'function' ? o(props) : o);
  const options = { ...opt(screenOptions), ...opt(item.options) };
  const content = item.component ? (
    <item.component {...props} />
  ) : (
    item.children(props)
  );
  const routes = screens.map((s) => ({ name: s.name, key: s.name }));
  return (
    <View style={{ flex: 1, backgroundColor: '#FBFCFE' }}>
      {options.presentation === 'transparentModal' && (
        <img
          alt=""
          src="../../public/screens/login.webp"
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      )}
      {Bar ? (
        <View
          style={{
            height: 58,
            paddingLeft: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {options.headerTitle()}
          {options.headerRight()}
        </View>
      ) : (
        options.headerShown !== false && (
          <div className="head">
            <b>‹</b>
            {options.title || item.name}
          </div>
        )
      )}
      {content}
      {Bar && (
        <Bar
          state={{ routes, index: screens.indexOf(item) }}
          descriptors={Object.fromEntries(screens.map((s) => [s.name, s]))}
          navigation={navigation}
          insets={useSafeAreaInsets()}
        />
      )}
    </View>
  );
}
export const createNativeStackNavigator = () => ({
  Navigator,
  Screen: () => null,
});
export const createBottomTabNavigator = createNativeStackNavigator;

export const useIsFocused = () => true;

import React, { Suspense } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Platform,
  Text,
  View,
  StyleSheet,
} from 'react-native';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
  DrawerItemList,
} from '@react-navigation/drawer';
import type { DrawerContentComponentProps } from '@react-navigation/drawer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { enabledModules } from './moduleRegistry';

const Drawer = createDrawerNavigator();

function Loader() {
  return (
    <View style={styles.loaderContainer}>
      <ActivityIndicator size="large" />
    </View>
  );
}

/** iOS: safe insets (notch, status bar); lists module switches clearly. */
function AppDrawerContent(props: DrawerContentComponentProps) {
  const insets = useSafeAreaInsets();
  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={{
        paddingTop: Math.max(insets.top, 12),
        paddingBottom: insets.bottom + 12,
      }}
      // iOS: dimmed separator feel without extra lib
      style={Platform.OS === 'ios' ? { backgroundColor: '#f2f2f7' } : undefined}>
      <Text style={styles.drawerLabel}>Switch module</Text>
      <DrawerItemList {...props} />
    </DrawerContentScrollView>
  );
}

export function RootNavigator() {
  if (enabledModules.length === 0) {
    return (
      <View style={styles.loaderContainer}>
        <Text style={styles.emptyText}>No modules are enabled.</Text>
      </View>
    );
  }

  const hasMutualFunds = enabledModules.some(m => m.key === 'MutualFunds');
  const initialModule = hasMutualFunds
    ? 'MutualFunds'
    : (enabledModules[0]?.key ?? 'MutualFunds');

  return (
    <Drawer.Navigator
      initialRouteName={initialModule}
      drawerContent={props => <AppDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        // iOS: classic overlay slide; still swipeable from left edge
        drawerType: Platform.select({ ios: 'slide', default: 'front' }),
        drawerActiveTintColor: '#007aff',
        drawerInactiveTintColor: '#1c1c1e',
        overlayColor: 'rgba(0,0,0,0.35)',
        swipeEnabled: true,
        swipeEdgeWidth: 48,
        drawerStyle: {
          width: Math.min(320, Dimensions.get('window').width * 0.9),
        },
      }}>
      {enabledModules.map(moduleConfig => {
        const LazyModuleRoot = React.lazy(async () => {
          const mod = await moduleConfig.loader();
          return { default: mod.default.root };
        });

        return (
          <Drawer.Screen
            key={moduleConfig.key}
            name={moduleConfig.key}
            options={{ title: moduleConfig.title, headerShown: false }}>
            {() => (
              <Suspense fallback={<Loader />}>
                <LazyModuleRoot />
              </Suspense>
            )}
          </Drawer.Screen>
        );
      })}
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#334155',
  },
  drawerLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    color: '#8e8e93',
    paddingHorizontal: 16,
    marginBottom: 6,
  },
});

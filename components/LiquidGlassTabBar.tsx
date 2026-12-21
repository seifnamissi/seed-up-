import React from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSymbol } from './IconSymbol';
import { colors } from '../styles/commonStyles';

type NavName = 'home' | 'wallet' | 'profil';

const labels: Record<NavName, string> = {
  home: 'Accueil',
  wallet: 'Portefeuille',
  profil: 'Profil',
};

const icons: Record<NavName, 'house.fill' | 'creditcard.fill' | 'person.fill'> = {
  home: 'house.fill',
  wallet: 'creditcard.fill',
  profil: 'person.fill',
};

export default function LiquidGlassTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  const routes = state.routes.filter((route) => route.name === 'home' || route.name === 'wallet' || route.name === 'profil');

  return (
    <View style={[styles.root, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.shell}>
        <BlurView
          intensity={Platform.OS === 'ios' ? 70 : 0}
          tint="light"
          pointerEvents="none"
          style={StyleSheet.absoluteFillObject}
        />
        <View style={styles.innerGlow} pointerEvents="none" />
        <View style={styles.row}>
          {routes.map((route) => {
            const routeName = route.name as NavName;
            const isFocused = state.routes[state.index]?.key === route.key;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={descriptors[route.key]?.options?.tabBarAccessibilityLabel}
                testID={descriptors[route.key]?.options?.tabBarButtonTestID}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.item}
                hitSlop={10}
              >
                <View style={[styles.iconWrap, isFocused && styles.iconWrapActive]}>
                  <IconSymbol
                    name={icons[routeName]}
                    size={routeName === 'home' ? 23 : 21}
                    color={isFocused ? colors.primary : colors.textSecondary}
                  />
                </View>
                <Text style={[styles.label, isFocused && styles.labelActive]}>{labels[routeName]}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: 'transparent',
    paddingTop: 6,
    paddingHorizontal: 12,
  },
  shell: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.95)',
    shadowColor: '#0C1248',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 10,
  },
  innerGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  item: {
    flex: 1,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: 'rgba(16, 30, 132, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 30, 132, 0.18)',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  labelActive: {
    color: colors.primary,
  },
});

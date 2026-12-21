import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/components/IconSymbol';
import { colors } from '@/styles/commonStyles';

const labels: Record<string, string> = {
  home: 'Accueil',
  wallet: 'Portefeuille',
  porteur: 'Espace',
  profil: 'Profil',
};

const icons: Record<string, any> = {
  home: 'house.fill',
  wallet: 'creditcard.fill',
  porteur: 'folder.fill',
  profil: 'person.fill',
};

export default function RoleTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 6) }]}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const routeLabel = labels[route.name] ?? route.name;
        const iconName = icons[route.name] ?? 'circle';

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

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={onPress}
            style={styles.item}
          >
            <IconSymbol
              name={iconName}
              size={22}
              color={isFocused ? colors.primary : colors.textSecondary}
            />
            <Text style={[styles.label, { color: isFocused ? colors.primary : colors.textSecondary }]}>
              {routeLabel}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingTop: 6,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 54,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
});

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Dimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { IconSymbol } from '@/components/IconSymbol';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/styles/commonStyles';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';

export interface TabBarItem {
  name: string;
  icon: string;
  label: string;
}

interface FloatingTabBarProps {
  tabs: TabBarItem[];
  containerWidth?: number;
  borderRadius?: number;
  bottomMargin?: number;
}

export default function FloatingTabBar({
  state,
  descriptors,
  navigation,
  tabs,
  containerWidth = Dimensions.get('window').width - 32,
  borderRadius = 24,
  bottomMargin = 16,
}: FloatingTabBarProps & BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  console.log('[FloatingTabBar] Rendering:', {
    stateIndex: state.index,
    routesCount: state.routes.length,
    tabsCount: tabs.length,
    routes: state.routes.map(r => r.name),
    tabs: tabs.map(t => t.name)
  });

  const glassBackground = theme.dark
    ? 'rgba(28,28,30,0.85)'
    : 'rgba(255,255,255,0.85)';
  const glassBorder = theme.dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  const indicatorColor = theme.dark ? 'rgba(255,255,255,0.08)' : 'rgba(50,205,50,0.12)';

  const tabWidth = containerWidth / Math.max(1, tabs.length);

  const handleTabPress = (index: number) => {
    console.log('[FloatingTabBar] Tab pressed:', {
      index,
      currentIndex: state.index,
      routeName: state.routes[index]?.name,
      tabName: tabs[index]?.name
    });

    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch (e) {
      console.log('[FloatingTabBar] Haptics error:', e);
    }

    const event = navigation.emit({
      type: 'tabPress',
      target: state.routes[index].key,
      canPreventDefault: true,
    });

    const isFocused = state.index === index;

    if (!isFocused && !event.defaultPrevented) {
      console.log('[FloatingTabBar] Navigating to:', state.routes[index].name);
      navigation.navigate(state.routes[index].name, state.routes[index].params);
    }
  };

  const Indicator = (
    <View
      style={[
        styles.indicator,
        {
          width: tabWidth,
          left: state.index * tabWidth,
          backgroundColor: indicatorColor,
        },
      ]}
    />
  );

  const TabButtons = (
    <>
      {tabs.map((tab, index) => {
        const isFocused = state.index === index;
        return (
          <TouchableOpacity
            key={tab.name}
            style={styles.tab}
            onPress={() => handleTabPress(index)}
            activeOpacity={0.7}            hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}          >
            <IconSymbol
              name={tab.icon as any}
              size={24}
              color={isFocused ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.label,
                { color: isFocused ? colors.primary : colors.textSecondary },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </>
  );

  // Calculate proper bottom position
  const bottomPosition = Math.max(insets.bottom, bottomMargin);

  console.log('[FloatingTabBar] Bottom position:', bottomPosition, 'Insets:', insets);

  return (
    <View style={styles.container} pointerEvents="box-none">
      {Platform.OS === 'ios' || Platform.OS === 'web' ? (
        <BlurView
          intensity={80}
          tint={theme.dark ? 'dark' : 'light'}
          style={[
            styles.tabBar,
            {
              width: containerWidth,
              borderRadius: borderRadius,
              backgroundColor: glassBackground,
              marginBottom: bottomPosition,
              borderWidth: 1,
              borderColor: glassBorder,
            },
          ]}
          pointerEvents="auto"
        >
          {Indicator}
          {TabButtons}
        </BlurView>
      ) : (
        <View
          style={[
            styles.tabBar,
            {
              width: containerWidth,
              borderRadius: borderRadius,
              backgroundColor: glassBackground,
              marginBottom: bottomPosition,
              borderWidth: 1,
              borderColor: glassBorder,
            },
          ]}
          pointerEvents="auto"
        >
          {Indicator}
          {TabButtons}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
    zIndex: 9999,
    elevation: 20,
  },
  tabBar: {
    flexDirection: 'row',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 12,
    minHeight: 68,
  },
  indicator: {
    position: 'absolute',
    height: '100%',
    borderRadius: 20,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
});

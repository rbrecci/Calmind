import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from './icon';
import { Text } from './text';
import { Colors, MinTouchTarget, Spacing } from './tokens';

export type TextMenuProps = {
  label: string;
  items: readonly { key: string; label: string; onPress: () => void }[];
  disabled?: boolean;
};

// Lista que abre no lugar, só em texto, para atalhos secundários que não devem pesar na tela.
// Sem fundo, borda ou efeito de toque de propósito: o peso visual fica com a ação principal.
export function TextMenu({ label, items, disabled = false }: TextMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled }}
        aria-expanded={open}
        disabled={disabled}
        onPress={() => setOpen((current) => !current)}
        style={styles.trigger}>
        <Text variant="small" color="textSecondary">{label}</Text>
        <Icon name={open ? 'caret-up' : 'caret-down'} size={16} color={Colors.textSecondary} />
      </Pressable>
      {open
        ? items.map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            disabled={disabled}
            onPress={item.onPress}
            style={styles.item}>
            <Text variant="small">{item.label}</Text>
          </Pressable>
        ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: MinTouchTarget, // RNF-35
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  item: {
    minHeight: MinTouchTarget, // RNF-35
    alignItems: 'center',
    justifyContent: 'center',
  },
});

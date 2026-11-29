import { StyleSheet, View } from 'react-native';

import { Icon } from './icon';
import { Text } from './text';
import { Colors, Radius, Spacing } from './tokens';

// Aviso permanente (não prescrição, rótulo da IA). Sem botão de fechar de propósito (CA-43.2);
// quem usa o põe no `header` da tela, para ele não rolar junto.
export function Notice({ text }: { text: string }) {
  return (
    <View accessible style={styles.box}>
      <Icon name="info" size={20} />
      <Text variant="small" style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Colors.text,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
  },
  text: { flex: 1 },
});

import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { Appear } from './appear';
import { Colors, Radius, Spacing } from './tokens';

export function Card({ children }: { children: ReactNode }) {
  return <Appear style={styles.card}>{children}</Appear>;
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, gap: Spacing.two, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md },
});

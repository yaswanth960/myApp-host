import React, { type ReactNode } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

type ModuleScreenProps = {
  title: string;
  subtitle: string;
  children?: ReactNode;
};

export function ModuleScreen({ title, subtitle, children }: ModuleScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {children ? <View style={styles.content}>{children}</View> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, padding: 16, gap: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { fontSize: 16, color: '#475569' },
  content: { marginTop: 12 },
});

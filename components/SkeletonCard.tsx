import { View, StyleSheet } from 'react-native';
import { appTheme } from '../theme';

const { colors, spacing, radius } = appTheme;

interface SkeletonCardProps {
  variant?: 'shop' | 'product';
}

export function SkeletonCard({ variant = 'shop' }: SkeletonCardProps) {
  if (variant === 'shop') {
    return (
      <View style={styles.shopCard}>
        <View style={styles.shopCardContent}>
          {/* Shop name skeleton */}
          <View style={[styles.skeletonLine, styles.shopNameSkeleton]} />
          {/* Category and distance skeleton */}
          <View style={[styles.skeletonLine, styles.shopMetaSkeleton]} />
          {/* Tags skeleton */}
          <View style={styles.tagsContainer}>
            <View style={[styles.skeletonTag]} />
            <View style={[styles.skeletonTag]} />
            <View style={[styles.skeletonTag]} />
          </View>
        </View>
      </View>
    );
  }

  // Product variant
  return (
    <View style={styles.productCard}>
      <View style={styles.productCardContent}>
        {/* Product name skeleton */}
        <View style={[styles.skeletonLine, styles.productNameSkeleton]} />
        {/* Description skeleton */}
        <View style={[styles.skeletonLine, styles.productDescSkeleton]} />
        {/* Price and stock skeleton */}
        <View style={styles.productFooterSkeleton}>
          <View style={[styles.skeletonLine, styles.priceSkeleton]} />
          <View style={[styles.skeletonLine, styles.stockSkeleton]} />
        </View>
        {/* Button skeleton */}
        <View style={[styles.skeletonLine, styles.buttonSkeleton]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shopCard: {
    marginBottom: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    padding: spacing.lg,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  shopCardContent: {
    gap: spacing.md,
  },
  productCard: {
    marginBottom: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    padding: spacing.lg,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  productCardContent: {
    gap: spacing.md,
  },
  skeletonLine: {
    backgroundColor: colors.borderSubtle,
    borderRadius: radius.sm,
    height: 16,
  },
  shopNameSkeleton: {
    width: '70%',
    height: 20,
  },
  shopMetaSkeleton: {
    width: '50%',
    height: 14,
  },
  tagsContainer: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  skeletonTag: {
    width: 80,
    height: 24,
    backgroundColor: colors.borderSubtle,
    borderRadius: radius.pill,
  },
  productNameSkeleton: {
    width: '75%',
    height: 20,
  },
  productDescSkeleton: {
    width: '100%',
    height: 14,
    marginTop: spacing.xs,
  },
  productFooterSkeleton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  priceSkeleton: {
    width: 80,
    height: 24,
  },
  stockSkeleton: {
    width: 100,
    height: 14,
  },
  buttonSkeleton: {
    width: '100%',
    height: 44,
    borderRadius: radius.pill,
    marginTop: spacing.md,
  },
});


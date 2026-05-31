import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NEO, brutalShadow } from '../theme/neoBrutal';
import { TOKENS } from '../theme/tokens';
import {
  formatLocalDateTime,
  parseParkingInstant,
  parkingDurationMs,
} from '../utils/parkingDateTime';

function pad(n: number) {
  return String(n).padStart(2, '0');
}

type Props = {
  exitTimeIso: string;
  entryTimeIso: string;
  activatedAtIso: string | null;
  onExpired?: () => void;
};

export const ParkingPassTimer: React.FC<Props> = ({
  exitTimeIso,
  entryTimeIso,
  activatedAtIso,
  onExpired,
}) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const exitAt = parseParkingInstant(exitTimeIso);
  const entryAt = parseParkingInstant(entryTimeIso);
  const activatedAt = activatedAtIso ? parseParkingInstant(activatedAtIso) : null;

  const { h, m, s, expired, progress, waitingLabel } = useMemo(() => {
    if (!exitAt) {
      return {
        h: '00',
        m: '00',
        s: '00',
        expired: false,
        progress: 0,
        waitingLabel: 'Pass times unavailable — pull to refresh',
      };
    }

    if (!activatedAt) {
      const bookedMs =
        entryAt && exitAt ? parkingDurationMs(entryAt, exitAt) : 0;
      const bookedH = Math.floor(bookedMs / 3600000);
      const bookedM = Math.floor((bookedMs % 3600000) / 60000);
      const window =
        entryAt && exitAt
          ? `${formatLocalDateTime(entryAt)} → ${formatLocalDateTime(exitAt)}`
          : formatLocalDateTime(exitAt);
      return {
        h: '00',
        m: '00',
        s: '00',
        expired: false,
        progress: 0,
        waitingLabel: `Reserved ${bookedH}h ${bookedM}m · ${window}. Timer starts when admin scans at entry.`,
      };
    }

    const remaining = exitAt.getTime() - Date.now();
    if (remaining <= 0) {
      return {
        h: '00',
        m: '00',
        s: '00',
        expired: true,
        progress: 0,
        waitingLabel: '',
      };
    }
    const totalSec = Math.floor(remaining / 1000);
    const hours = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const totalMs = parkingDurationMs(activatedAt, exitAt);
    const prog = totalMs > 0 ? Math.min(1, Math.max(0, remaining / totalMs)) : 0;
    return {
      h: pad(hours),
      m: pad(mins),
      s: pad(secs),
      expired: false,
      progress: prog,
      waitingLabel: '',
    };
  }, [exitAt, entryAt, activatedAt, exitTimeIso, entryTimeIso, activatedAtIso, tick]);

  useEffect(() => {
    if (expired) onExpired?.();
  }, [expired, onExpired]);

  if (!activatedAt) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.label}>Parking window</Text>
        <Text style={styles.waiting}>{waitingLabel}</Text>
      </View>
    );
  }

  if (!exitAt) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.waiting}>Could not read pass end time</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Time remaining</Text>
      <Text style={styles.until}>Until {formatLocalDateTime(exitAt)}</Text>
      <View style={styles.ringOuter}>
        <View style={[styles.ringProgress, { width: `${progress * 100}%` }]} />
        <View style={styles.ringInner}>
          <Text style={styles.timeMain}>
            {h}:{m}
          </Text>
          <Text style={styles.timeSec}>{s} sec</Text>
        </View>
      </View>
      {expired ? <Text style={styles.expired}>Pass expired</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', marginVertical: TOKENS.spacing.lg },
  label: {
    fontSize: TOKENS.font.sm,
    fontWeight: '900',
    color: NEO.ink,
    marginBottom: TOKENS.spacing.sm,
  },
  until: {
    fontSize: TOKENS.font.xs,
    fontWeight: '600',
    color: NEO.textSub,
    marginBottom: TOKENS.spacing.md,
    textAlign: 'center',
  },
  waiting: {
    fontSize: TOKENS.font.sm,
    color: NEO.ink,
    textAlign: 'center',
    fontWeight: '800',
    paddingHorizontal: TOKENS.spacing.md,
    lineHeight: 20,
  },
  ringOuter: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: NEO.white,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    ...brutalShadow(4),
  },
  ringProgress: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    height: 8,
    backgroundColor: NEO.bgAlt,
  },
  ringInner: {
    width: 168,
    height: 168,
    borderRadius: 84,
    backgroundColor: NEO.ink,
    borderWidth: 3,
    borderColor: NEO.ink,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeMain: {
    fontSize: 36,
    fontWeight: '900',
    color: NEO.bgAlt,
    letterSpacing: 1,
  },
  timeSec: {
    fontSize: TOKENS.font.sm,
    fontWeight: '700',
    color: NEO.mint,
    marginTop: 4,
  },
  expired: {
    marginTop: TOKENS.spacing.sm,
    color: NEO.coral,
    fontWeight: '900',
    fontSize: TOKENS.font.sm,
  },
});

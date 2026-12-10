import * as Clipboard from 'expo-clipboard';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Network from 'expo-network';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ArrowLeft } from '@/components/icons/ArrowLeft';
import { Check } from '@/components/icons/Check';
import { Copy } from '@/components/icons/Copy';
import { Share as ShareIcon } from '@/components/icons/Share';
import { Touchable } from '@/components/Touchable/Touchable';
import { sessionCount } from '@/lan/auth';
import { startSharing, stopSharing, type SharingInfo } from '@/lan/sharing';
import { styles } from '@/styles/share.styles';
import { haptics } from '@/utils/haptics';
import { colors } from '@/utils/theme';

type Copied = 'address' | 'pin' | null;

export default function ShareScreen() {
  const db = useSQLiteContext();
  const [info, setInfo] = useState<SharingInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessions, setSessions] = useState(0);
  const [networkChanged, setNetworkChanged] = useState(false);
  const [copied, setCopied] = useState<Copied>(null);
  const infoRef = useRef<SharingInfo | null>(null);

  const stop = useCallback(async (reason: string | null = null) => {
    infoRef.current = null;
    setInfo(null);
    setSessions(0);
    setNetworkChanged(false);
    setError(reason);
    deactivateKeepAwake();
    await stopSharing();
  }, []);

  const start = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const started = await startSharing(db);
      infoRef.current = started;
      setInfo(started);
      setNetworkChanged(false);
      void activateKeepAwakeAsync();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Sharing could not start.');
    } finally {
      setBusy(false);
    }
  }, [db]);

  async function restart() {
    setBusy(true);
    await stop();
    await start();
  }

  useEffect(() => {
    if (!info) {
      return;
    }
    const timer = setInterval(() => setSessions(sessionCount()), 1000);
    const network = Network.addNetworkStateListener(() => {
      void Network.getIpAddressAsync().then((ip) => {
        if (infoRef.current && ip !== infoRef.current.ip) {
          setNetworkChanged(true);
        }
      });
    });
    return () => {
      clearInterval(timer);
      network.remove();
    };
  }, [info]);

  async function copy(kind: 'address' | 'pin', value: string) {
    await Clipboard.setStringAsync(value);
    haptics.tap();
    setCopied(kind);
    setTimeout(() => setCopied((current) => (current === kind ? null : current)), 1500);
  }

  async function shareAddress() {
    try {
      await Share.share({ message: address });
    } catch {
      // ignore
    }
  }

  const address = info ? `http://${info.ip}:${info.port}` : '';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.toolbar}>
        <Touchable onPress={() => router.back()} style={styles.back}>
          <ArrowLeft size={18} color={colors.text} />
        </Touchable>
        <Text style={styles.heading}>Share over LAN</Text>
      </View>
      <Text style={styles.intro}>
        Open your notes from a browser on the same Wi-Fi. Sharing stops when you leave this screen.
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {info ? (
        <>
          <Text style={styles.section}>Address</Text>
          <View style={styles.card}>
            <View style={styles.valueRow}>
              <Text style={styles.address} selectable numberOfLines={1}>
                {address}
              </Text>
              <Touchable style={styles.copy} onPress={() => void copy('address', address)}>
                {copied === 'address' ? (
                  <Check size={16} color={colors.text} />
                ) : (
                  <Copy size={16} color={colors.textDim} />
                )}
              </Touchable>
              <Touchable style={styles.copy} onPress={() => void shareAddress()}>
                <ShareIcon size={16} color={colors.textDim} />
              </Touchable>
            </View>
          </View>

          <Text style={styles.section}>Access PIN</Text>
          <View style={styles.card}>
            <View style={styles.valueRow}>
              <Text style={styles.pin} selectable>
                {info.pin}
              </Text>
              <Touchable style={styles.copy} onPress={() => void copy('pin', info.pin)}>
                {copied === 'pin' ? (
                  <Check size={16} color={colors.text} />
                ) : (
                  <Copy size={16} color={colors.textDim} />
                )}
              </Touchable>
            </View>
          </View>

          <Text style={styles.section}>Status</Text>
          <View style={styles.card}>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Server</Text>
              <Text style={styles.statusValue}>Running</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Connected browsers</Text>
              <Text style={styles.statusValue}>{sessions}</Text>
            </View>
          </View>

          {networkChanged ? (
            <>
              <Text style={styles.warning}>
                The network changed, so the address above may no longer work. Restart sharing to
                get a new one.
              </Text>
              <Touchable style={styles.button} onPress={() => void restart()} disabled={busy}>
                <Text style={styles.buttonLabel}>Restart sharing</Text>
              </Touchable>
            </>
          ) : null}

          <Text style={styles.warning}>
            This connection is not encrypted. Only share on a Wi-Fi network you trust.
          </Text>

          <Touchable
            style={[styles.button, styles.buttonDanger]}
            onPress={() => void stop()}
            disabled={busy}
          >
            <Text style={[styles.buttonLabel, styles.buttonLabelDanger]}>Stop sharing</Text>
          </Touchable>
        </>
      ) : (
        <>
          <Text style={styles.warning}>
            This connection is not encrypted. Only share on a Wi-Fi network you trust.
          </Text>
          <Touchable style={styles.button} onPress={() => void start()} disabled={busy}>
            <Text style={styles.buttonLabel}>{busy ? 'Starting...' : 'Start sharing'}</Text>
          </Touchable>
        </>
      )}
    </SafeAreaView>
  );
}

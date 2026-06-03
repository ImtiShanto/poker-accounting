import { StatusBar } from 'expo-status-bar';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

function formatMoney(value) {
  return `$${value.toFixed(2)}`;
}

export default function App() {
  const [sessionName, setSessionName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [buyIn, setBuyIn] = useState('');
  const [cashOut, setCashOut] = useState('');
  const [players, setPlayers] = useState([]);

  const totals = useMemo(() => {
    const totalBuyIns = players.reduce((sum, player) => {
      const playerBuyIns = player.buyIns.reduce((a, b) => a + b, 0);
      return sum + playerBuyIns;
    }, 0);
    const totalCashOuts = players.reduce((sum, player) => sum + player.cashOut, 0);
    return {
      totalBuyIns,
      totalCashOuts,
      difference: totalCashOuts - totalBuyIns,
      playerCount: players.length,
    };
  }, [players]);

  const handleAddPlayer = () => {
    const name = playerName.trim();
    const buy = Number(buyIn);
    const cash = Number(cashOut);

    if (!name) {
      Alert.alert('Missing name', 'Please enter a player name.');
      return;
    }

    if (Number.isNaN(buy) || buy < 0 || Number.isNaN(cash) || cash < 0) {
      Alert.alert('Invalid amounts', 'Buy-in and cash-out must be valid numbers.');
      return;
    }

    const existingPlayer = players.find((p) => p.name.toLowerCase() === name.toLowerCase());

    if (existingPlayer) {
      setPlayers((current) =>
        current.map((p) =>
          p.id === existingPlayer.id
            ? { ...p, buyIns: [...p.buyIns, buy], cashOut: cash }
            : p
        )
      );
    } else {
      setPlayers((current) => [
        ...current,
        {
          id: Date.now().toString(),
          name,
          buyIns: [buy],
          cashOut: cash,
        },
      ]);
    }

    setPlayerName('');
    setBuyIn('');
    setCashOut('');
  };

  const handleRemovePlayer = (id) => {
    setPlayers((current) => current.filter((player) => player.id !== id));
  };

  const handleAddBuyIn = (playerId) => {
    Alert.prompt(
      'Add Buy-in',
      'Enter buy-in amount:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: (value) => {
            const amount = Number(value);
            if (!Number.isNaN(amount) && amount > 0) {
              setPlayers((current) =>
                current.map((p) =>
                  p.id === playerId
                    ? { ...p, buyIns: [...p.buyIns, amount] }
                    : p
                )
              );
            }
          },
        },
      ],
      'plain-text',
      '0'
    );
  };

  const handleEditBuyIn = (playerId, buyInIndex) => {
    const player = players.find((p) => p.id === playerId);
    if (!player) return;

    Alert.prompt(
      'Edit Buy-in',
      `Edit buy-in amount:`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: (value) => {
            const amount = Number(value);
            if (!Number.isNaN(amount) && amount >= 0) {
              setPlayers((current) =>
                current.map((p) => {
                  if (p.id === playerId) {
                    const newBuyIns = [...p.buyIns];
                    if (amount === 0) {
                      newBuyIns.splice(buyInIndex, 1);
                    } else {
                      newBuyIns[buyInIndex] = amount;
                    }
                    return { ...p, buyIns: newBuyIns };
                  }
                  return p;
                })
              );
            }
          },
        },
      ],
      'plain-text',
      String(player.buyIns[buyInIndex] || 0)
    );
  };

  const handleRemoveBuyIn = (playerId, buyInIndex) => {
    setPlayers((current) =>
      current.map((p) => {
        if (p.id === playerId) {
          const newBuyIns = p.buyIns.filter((_, i) => i !== buyInIndex);
          return { ...p, buyIns: newBuyIns };
        }
        return p;
      })
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Text style={styles.sectionLabel}>Poker session</Text>
            <Text style={styles.heading}>Poker Accounting</Text>
          </View>

          <View style={styles.sessionCard}>
            <Text style={styles.label}>Session name</Text>
            <TextInput
              style={styles.input}
              value={sessionName}
              onChangeText={setSessionName}
              placeholder="Friday night poker"
              returnKeyType="done"
            />
          </View>

          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total buy-ins</Text>
              <Text style={styles.summaryValue}>{formatMoney(totals.totalBuyIns)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total cash-outs</Text>
              <Text style={styles.summaryValue}>{formatMoney(totals.totalCashOuts)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Table difference</Text>
              <Text style={styles.summaryValue}>{formatMoney(totals.difference)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Players tracked</Text>
              <Text style={styles.summaryValue}>{totals.playerCount}</Text>
            </View>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Add a player</Text>
            <TextInput
              style={styles.input}
              value={playerName}
              onChangeText={setPlayerName}
              placeholder="Player name"
              autoCapitalize="words"
              returnKeyType="next"
            />
            <TextInput
              style={styles.input}
              value={buyIn}
              onChangeText={setBuyIn}
              placeholder="Buy-in"
              keyboardType="numeric"
              returnKeyType="next"
            />
            <TextInput
              style={styles.input}
              value={cashOut}
              onChangeText={setCashOut}
              placeholder="Cash-out"
              keyboardType="numeric"
              returnKeyType="done"
            />
            <Pressable style={styles.button} onPress={handleAddPlayer}>
              <Text style={styles.buttonText}>Add player</Text>
            </Pressable>
          </View>

          <View style={styles.ledgerCard}>
            <View style={styles.ledgerHeader}>
              <View>
                <Text style={styles.sectionLabel}>Session ledger</Text>
                <Text style={styles.ledgerTitle}>Player results</Text>
              </View>
            </View>

            {players.length === 0 ? (
              <Text style={styles.emptyState}>
                No players yet. Add a buy-in and cash-out to start tracking the session.
              </Text>
            ) : (
              <FlatList
                data={players}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => {
                  const totalBuyIn = item.buyIns.reduce((sum, b) => sum + b, 0);
                  const net = item.cashOut - totalBuyIn;
                  const backgroundColor = net > 0 ? '#f0faf7' : net < 0 ? '#faf4f2' : '#f8faf7';
                  return (
                    <View style={[styles.playerRow, { backgroundColor }]}>
                      <View style={styles.playerInfo}>
                        <Text style={styles.playerName}>{item.name}</Text>
                        <View style={styles.buyInsList}>
                          {item.buyIns.map((buyInAmount, index) => (
                            <View key={`${item.id}-${index}`} style={styles.buyInItem}>
                              <Text style={styles.buyInText}>
                                Buy-in {index + 1}: {formatMoney(buyInAmount)}
                              </Text>
                              <View style={styles.buyInActions}>
                                <Pressable onPress={() => handleEditBuyIn(item.id, index)}>
                                  <Text style={styles.actionText}>✎</Text>
                                </Pressable>
                                <Pressable onPress={() => handleRemoveBuyIn(item.id, index)}>
                                  <Text style={styles.actionRemoveText}>×</Text>
                                </Pressable>
                              </View>
                            </View>
                          ))}
                        </View>
                        <Pressable onPress={() => handleAddBuyIn(item.id)} style={styles.addBuyInButton}>
                          <Text style={styles.addBuyInText}>+ Add buy-in</Text>
                        </Pressable>
                        <Text style={styles.playerMeta}>Cash-out {formatMoney(item.cashOut)}</Text>
                      </View>
                      <View style={styles.playerRight}>
                        <Text style={[styles.netValue, net > 0 ? styles.netWin : net < 0 ? styles.netLoss : styles.netEven]}>
                          {formatMoney(net)}
                        </Text>
                        <Pressable onPress={() => handleRemovePlayer(item.id)} style={styles.removeButton}>
                          <Text style={styles.removeText}>Remove</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                }}
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f7f4',
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  sectionLabel: {
    color: '#15583c',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  heading: {
    fontSize: 32,
    fontWeight: '800',
    color: '#17201b',
  },
  sessionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#dce3dc',
    marginBottom: 16,
    padding: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    minWidth: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#dce3dc',
    padding: 16,
    marginBottom: 12,
  },
  summaryLabel: {
    color: '#677068',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#17201b',
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#dce3dc',
    padding: 16,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: '#dce3dc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    color: '#17201b',
    backgroundColor: '#fdfdfd',
  },
  button: {
    backgroundColor: '#1f7a54',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  ledgerCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#dce3dc',
    padding: 16,
  },
  ledgerHeader: {
    marginBottom: 12,
  },
  ledgerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#17201b',
  },
  emptyState: {
    color: '#677068',
    paddingVertical: 20,
    lineHeight: 22,
  },
  playerRow: {
    borderTopWidth: 1,
    borderTopColor: '#e9eee9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  playerInfo: {
    flex: 1,
    paddingRight: 12,
  },
  playerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#17201b',
    marginBottom: 6,
  },
  buyInsList: {
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e9eee9',
  },
  buyInItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  buyInText: {
    color: '#15583c',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  buyInActions: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 8,
  },
  actionText: {
    color: '#677068',
    fontSize: 14,
    fontWeight: '700',
  },
  actionRemoveText: {
    color: '#b23b3b',
    fontSize: 16,
    fontWeight: '700',
  },
  addBuyInButton: {
    marginBottom: 8,
  },
  addBuyInText: {
    color: '#1f7a54',
    fontSize: 12,
    fontWeight: '700',
  },
  playerMeta: {
    color: '#677068',
    fontSize: 12,
    lineHeight: 18,
  },
  playerRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  netValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  netWin: {
    color: '#0d7a4e',
    fontWeight: '700',
  },
  netLoss: {
    color: '#a33c2f',
    fontWeight: '700',
  },
  netEven: {
    color: '#677068',
    fontWeight: '700',
  },
  removeButton: {
    marginTop: 10,
  },
  removeText: {
    color: '#b23b3b',
    fontWeight: '700',
  },
});

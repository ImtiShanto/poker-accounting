import 'package:flutter/material.dart';

void main() {
  runApp(const PokerAccountingApp());
}

class PokerAccountingApp extends StatelessWidget {
  const PokerAccountingApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Poker Accounting',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF1F7A54)),
        useMaterial3: true,
      ),
      home: const HomePage(),
    );
  }
}

class PlayerEntry {
  PlayerEntry({required this.name, required this.buyIns, required this.cashOut});

  final String name;
  final List<double> buyIns;
  final double cashOut;

  double get totalBuyIn => buyIns.fold(0, (sum, b) => sum + b);
  double get net => cashOut - totalBuyIn;
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  final _sessionController = TextEditingController();
  final _nameController = TextEditingController();
  final _buyInController = TextEditingController();
  final _cashOutController = TextEditingController();
  final List<PlayerEntry> _players = [];

  double get _totalBuyIns => _players.fold(0, (sum, player) => sum + player.totalBuyIn);
  double get _totalCashOuts => _players.fold(0, (sum, player) => sum + player.cashOut);
  double get _difference => _totalCashOuts - _totalBuyIns;

  void _addPlayer() {
    final name = _nameController.text.trim();
    final buyIn = double.tryParse(_buyInController.text) ?? -1;
    final cashOut = double.tryParse(_cashOutController.text) ?? -1;

    if (name.isEmpty || buyIn < 0 || cashOut < 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a valid name, buy-in and cash-out.')),
      );
      return;
    }

    final existingIndex = _players.indexWhere((p) => p.name.toLowerCase() == name.toLowerCase());

    setState(() {
      if (existingIndex >= 0) {
        // Add to existing player's buy-ins
        final existing = _players[existingIndex];
        _players[existingIndex] = PlayerEntry(
          name: existing.name,
          buyIns: [...existing.buyIns, buyIn],
          cashOut: cashOut,
        );
      } else {
        _players.add(PlayerEntry(name: name, buyIns: [buyIn], cashOut: cashOut));
      }
      _nameController.clear();
      _buyInController.clear();
      _cashOutController.clear();
    });
  }

  void _editBuyIn(int playerIndex, int buyInIndex) {
    final player = _players[playerIndex];
    final currentAmount = player.buyIns[buyInIndex];

    showDialog(
      context: context,
      builder: (context) {
        final controller = TextEditingController(text: currentAmount.toString());
        return AlertDialog(
          title: const Text('Edit Buy-in'),
          content: TextField(
            controller: controller,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Amount'),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            TextButton(
              onPressed: () {
                final newAmount = double.tryParse(controller.text) ?? -1;
                if (newAmount >= 0) {
                  setState(() {
                    if (newAmount == 0) {
                      player.buyIns.removeAt(buyInIndex);
                    } else {
                      player.buyIns[buyInIndex] = newAmount;
                    }
                  });
                }
                Navigator.pop(context);
              },
              child: const Text('Update'),
            ),
          ],
        );
      },
    );
  }

  void _removeBuyIn(int playerIndex, int buyInIndex) {
    setState(() {
      _players[playerIndex].buyIns.removeAt(buyInIndex);
    });
  }

  void _addBuyIn(int playerIndex) {
    showDialog(
      context: context,
      builder: (context) {
        final controller = TextEditingController();
        return AlertDialog(
          title: const Text('Add Buy-in'),
          content: TextField(
            controller: controller,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Amount'),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            TextButton(
              onPressed: () {
                final amount = double.tryParse(controller.text) ?? -1;
                if (amount > 0) {
                  setState(() {
                    _players[playerIndex].buyIns.add(amount);
                  });
                }
                Navigator.pop(context);
              },
              child: const Text('Add'),
            ),
          ],
        );
      },
    );
  }

  void _removePlayer(int index) {
    setState(() {
      _players.removeAt(index);
    });
  }

  @override
  void dispose() {
    _sessionController.dispose();
    _nameController.dispose();
    _buyInController.dispose();
    _cashOutController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Poker Accounting'),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Session name', style: TextStyle(fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              TextField(
                controller: _sessionController,
                decoration: const InputDecoration(
                  hintText: 'Friday night poker',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  _buildSummaryCard('Buy-ins', _totalBuyIns, currency: true),
                  const SizedBox(width: 12),
                  _buildSummaryCard('Cash-outs', _totalCashOuts, currency: true),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  _buildSummaryCard('Difference', _difference, currency: true),
                  const SizedBox(width: 12),
                  _buildSummaryCard('Players', _players.length.toDouble(), currency: false),
                ],
              ),
              const SizedBox(height: 24),
              Card(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text('Add a player', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _nameController,
                        decoration: const InputDecoration(labelText: 'Name', border: OutlineInputBorder()),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _buyInController,
                        decoration: const InputDecoration(labelText: 'Buy-in', border: OutlineInputBorder()),
                        keyboardType: TextInputType.number,
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _cashOutController,
                        decoration: const InputDecoration(labelText: 'Cash-out', border: OutlineInputBorder()),
                        keyboardType: TextInputType.number,
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton(onPressed: _addPlayer, child: const Text('Add player')),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 24),
              const Text('Player results', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 12),
              if (_players.isEmpty)
                const Card(
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(16))),
                  child: Padding(
                    padding: EdgeInsets.all(16),
                    child: Text('No players yet. Add buy-in and cash-out values to start tracking.'),
                  ),
                )
              else
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: _players.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 12),
                  itemBuilder: (context, index) {
                    final player = _players[index];
                    final backgroundColor = player.net > 0
                        ? Colors.green.shade50
                        : player.net < 0
                            ? Colors.red.shade50
                            : Colors.grey.shade50;
                    return Card(
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      color: backgroundColor,
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(player.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                                  const SizedBox(height: 8),
                                  ...player.buyIns.asMap().entries.map((entry) {
                                    final buyInIndex = entry.key;
                                    final buyInAmount = entry.value;
                                    return Padding(
                                      padding: const EdgeInsets.only(bottom: 4),
                                      child: Row(
                                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                        children: [
                                          Text(
                                            'Buy-in ${buyInIndex + 1}: \$${buyInAmount.toStringAsFixed(2)}',
                                            style: const TextStyle(fontSize: 12),
                                          ),
                                          Row(
                                            children: [
                                              InkWell(
                                                onTap: () => _editBuyIn(index, buyInIndex),
                                                child: const Padding(
                                                  padding: EdgeInsets.symmetric(horizontal: 4),
                                                  child: Text('✎', style: TextStyle(fontSize: 12, color: Colors.grey)),
                                                ),
                                              ),
                                              InkWell(
                                                onTap: () => _removeBuyIn(index, buyInIndex),
                                                child: const Padding(
                                                  padding: EdgeInsets.symmetric(horizontal: 4),
                                                  child: Text('×', style: TextStyle(fontSize: 14, color: Colors.red)),
                                                ),
                                              ),
                                            ],
                                          ),
                                        ],
                                      ),
                                    );
                                  }).toList(),
                                  const SizedBox(height: 4),
                                  TextButton(
                                    onPressed: () => _addBuyIn(index),
                                    style: TextButton.styleFrom(padding: EdgeInsets.zero),
                                    child: const Text('+ Add buy-in', style: TextStyle(fontSize: 11)),
                                  ),
                                  const SizedBox(height: 4),
                                  Text('Cash-out: \$${player.cashOut.toStringAsFixed(2)}'),
                                ],
                              ),
                            ),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: [
                                Text(
                                  '\$${player.net.toStringAsFixed(2)}',
                                  style: TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.bold,
                                    color: player.net > 0
                                        ? Colors.green.shade700
                                        : player.net < 0
                                            ? Colors.red.shade700
                                            : Colors.grey.shade700,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                TextButton(
                                  onPressed: () => _removePlayer(index),
                                  child: const Text('Remove'),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
            ],
          ),
        ),
      ),
    );
  }

  Expanded _buildSummaryCard(String title, double value, {required bool currency}) {
    return Expanded(
      child: Card(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: const TextStyle(color: Colors.grey, fontSize: 12, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              Text(
                  currency ? '\\$${value.toStringAsFixed(2)}' : value.toInt().toString(),
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

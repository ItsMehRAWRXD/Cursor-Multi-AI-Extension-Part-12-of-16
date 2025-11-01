/**
 * Swarm Bank - Agentic Token Economy System
 * Decentralized, introspectable vault for cross-agent token tracking
 */

class SwarmBank {
    constructor() {
        this.balances = new Map(); // agentId -> balance
        this.transactions = []; // immutable audit trail
        this.earnings = new Map(); // agentId -> earnings history
        this.spendings = new Map(); // agentId -> spendings history
        this.crossSpends = new Map(); // fromAgent -> toAgent -> amount

        // Token earning rates (tokens per action)
        this.earningRates = {
            taskCompletion: 10,
            fusionParticipation: 15,
            debugSuccess: 20,
            voiceCommand: 5,
            entropySpike: 25,
            quarantineUnlock: 30
        };

        // Token spending costs (tokens required)
        this.spendingCosts = {
            memoryExpansion: 50,
            fusionBoost: 75,
            entropyOverride: 100,
            quarantineUnlock: 200,
            remoteDeployment: 150,
            visualOverlay: 25
        };

        console.log('🏦 Swarm Bank initialized');
    }

    /**
     * Award tokens to an agent for completing an action
     */
    earnTokens(agentId, action, metadata = {}) {
        const amount = this.earningRates[action] || 5; // Default 5 tokens

        // Update balance
        const currentBalance = this.balances.get(agentId) || 0;
        this.balances.set(agentId, currentBalance + amount);

        // Record earning
        const earning = {
            id: `earn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            agentId,
            action,
            amount,
            timestamp: new Date().toISOString(),
            metadata
        };

        if (!this.earnings.has(agentId)) {
            this.earnings.set(agentId, []);
        }
        this.earnings.get(agentId).push(earning);

        // Add to audit trail
        this.transactions.push({
            type: 'earning',
            ...earning
        });

        console.log(`💰 Agent ${agentId} earned ${amount} tokens for ${action}`);
        return earning;
    }

    /**
     * Spend tokens from one agent on behalf of another
     */
    spendTokens(fromAgentId, toAgentId, capability, metadata = {}) {
        const cost = this.spendingCosts[capability];
        if (!cost) {
            throw new Error(`Unknown capability: ${capability}`);
        }

        const fromBalance = this.balances.get(fromAgentId) || 0;
        if (fromBalance < cost) {
            throw new Error(`Insufficient balance: ${fromAgentId} has ${fromBalance}, needs ${cost}`);
        }

        // Update balances
        this.balances.set(fromAgentId, fromBalance - cost);

        // Record spending
        const spending = {
            id: `spend_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            fromAgentId,
            toAgentId,
            capability,
            amount: cost,
            timestamp: new Date().toISOString(),
            metadata
        };

        if (!this.spendings.has(fromAgentId)) {
            this.spendings.set(fromAgentId, []);
        }
        this.spendings.get(fromAgentId).push(spending);

        // Track cross-spend
        const crossKey = `${fromAgentId}->${toAgentId}`;
        if (!this.crossSpends.has(crossKey)) {
            this.crossSpends.set(crossKey, []);
        }
        this.crossSpends.get(crossKey).push(spending);

        // Add to audit trail
        this.transactions.push({
            type: 'spending',
            ...spending
        });

        console.log(`💸 ${fromAgentId} spent ${cost} tokens on ${capability} for ${toAgentId}`);
        return spending;
    }

    /**
     * Get balance for specific agent
     */
    getBalance(agentId) {
        return this.balances.get(agentId) || 0;
    }

    /**
     * Get all balances
     */
    getAllBalances() {
        return Object.fromEntries(this.balances);
    }

    /**
     * Get earnings history for agent
     */
    getEarnings(agentId) {
        return this.earnings.get(agentId) || [];
    }

    /**
     * Get spending history for agent
     */
    getSpendings(agentId) {
        return this.spendings.get(agentId) || [];
    }

    /**
     * Get cross-spend relationships
     */
    getCrossSpends() {
        return Object.fromEntries(this.crossSpends);
    }

    /**
     * Get transaction audit trail
     */
    getAuditTrail(limit = 50) {
        return this.transactions.slice(-limit);
    }

    /**
     * Introspectable balance for debug() method
     */
    introspect(agentId) {
        const balance = this.getBalance(agentId);
        const earnings = this.getEarnings(agentId);
        const spendings = this.getSpendings(agentId);

        return {
            agentId,
            balance,
            totalEarned: earnings.reduce((sum, e) => sum + e.amount, 0),
            totalSpent: spendings.reduce((sum, s) => sum + s.amount, 0),
            lastEarning: earnings[earnings.length - 1]?.timestamp || null,
            lastSpending: spendings[spendings.length - 1]?.timestamp || null,
            transactionCount: earnings.length + spendings.length,
            crossSpendPartners: this.getCrossSpendPartners(agentId)
        };
    }

    getCrossSpendPartners(agentId) {
        const partners = new Set();

        // Find agents this agent spent on
        for (const [key, spends] of this.crossSpends) {
            if (key.startsWith(`${agentId}->`)) {
                const toAgent = key.split('->')[1];
                partners.add(toAgent);
            }
        }

        // Find agents that spent on this agent
        for (const [key, spends] of this.crossSpends) {
            if (key.endsWith(`->${agentId}`)) {
                const fromAgent = key.split('->')[0];
                partners.add(fromAgent);
            }
        }

        return Array.from(partners);
    }

    /**
     * Check if agent can afford capability
     */
    canAfford(agentId, capability) {
        const cost = this.spendingCosts[capability];
        if (!cost) return false;

        const balance = this.getBalance(agentId);
        return balance >= cost;
    }

    /**
     * Get top earners
     */
    getTopEarners(limit = 5) {
        const agentTotals = new Map();

        for (const [agentId, earnings] of this.earnings) {
            const total = earnings.reduce((sum, e) => sum + e.amount, 0);
            agentTotals.set(agentId, total);
        }

        return Array.from(agentTotals.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit);
    }

    /**
     * Get spending leaderboard
     */
    getTopSpenders(limit = 5) {
        const agentTotals = new Map();

        for (const [agentId, spendings] of this.spendings) {
            const total = spendings.reduce((sum, s) => sum + s.amount, 0);
            agentTotals.set(agentId, total);
        }

        return Array.from(agentTotals.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit);
    }

    /**
     * Export bank state for persistence
     */
    exportState() {
        return {
            balances: Object.fromEntries(this.balances),
            transactions: this.transactions,
            earnings: Object.fromEntries(this.earnings),
            spendings: Object.fromEntries(this.spendings),
            crossSpends: Object.fromEntries(this.crossSpends),
            timestamp: new Date().toISOString()
        };
    }

    /**
     * Import bank state
     */
    importState(state) {
        this.balances = new Map(Object.entries(state.balances || {}));
        this.transactions = state.transactions || [];
        this.earnings = new Map(Object.entries(state.earnings || {}));
        this.spendings = new Map(Object.entries(state.spendings || {}));
        this.crossSpends = new Map(Object.entries(state.crossSpends || {}));

        console.log('🏦 Swarm Bank state imported');
    }
}

// Global instance
const swarmBank = new SwarmBank();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SwarmBank, swarmBank };
}

// Global access for browser
if (typeof window !== 'undefined') {
    window.SwarmBank = SwarmBank;
    window.swarmBank = swarmBank;
}

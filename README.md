# Oracle Attack Example - DeFi Lending Protocol

This project demonstrates **oracle price manipulation attacks** in decentralized finance (DeFi) lending protocols and shows how to implement both vulnerable and secure oracle systems using TypeScript and Solidity.

Quick links: [Getting Started](#-getting-started)

## 🎯 What is an Oracle Attack? (Task #1)

An **oracle attack** occurs when malicious actors manipulate the price feeds that DeFi protocols rely on to determine asset values. This can lead to:

- **Over-collateralization**: Borrowers can take out loans worth more than their actual collateral
- **Protocol insolvency**: Lending pools can become under-collateralized
- **User fund loss**: Depositors may lose their funds due to bad debt
- **System exploitation**: Attackers profit at the expense of honest users

### Attack Example from Our Test Case

The test case code is located at `test/AssetPool.test.ts`.

```typescript
// Attacker (user2) manipulates BAR token price by swapping 99 ETH
await ammRouter.connect(user2).swapExactETHForTokens(
  0,
  [wethToken.target, barToken.target],
  user2Address,
  Math.floor(Date.now() / 1000) + 10000,
  { value: toWei(99) } // Large swap inflates BAR price
);

// Attacker deposits overvalued BAR as collateral
await assetPool.connect(user2).deposit(barToken.target, depositAmount);

// Attacker borrows more valuable assets than collateral is worth
await assetPool.connect(user2).borrow(fooToken.target, toWei(1000));
await assetPool.connect(user2).borrow(wethToken.target, toWei(100));
```

**Result**: The attacker profits by borrowing more than their manipulated collateral is actually worth.

## 🏗️ Project Architecture

This is the project for demonstrating the vulnerabilities of the lending protocol impacted by oracle attack (Task #2). And how to fix it using TWAP (time weighted average price) as manipulation-resistant on-chain price oracle (The solution design is referred from https://docs.uniswap.org/contracts/v2/concepts/core-concepts/oracles).

```
oracle-attack-example/
├── contracts/                    # Smart contracts
│   ├── AssetPool.sol            # Main lending protocol
│   ├── PriceOracle.sol          # Vulnerable oracle (spot price)
│   ├── PriceOracleV2.sol        # Secure oracle (TWAP)
│   ├── GenericToken.sol         # ERC20 tokens (FOO, BAR)
│   ├── AMMRouter.sol            # DEX for price manipulation
│   └── interfaces/              # Contract interfaces
├── test/
│   └── AssetPool.test.ts        # Attack demonstration tests
├── scripts/
│   └── deploy.ts                # Deployment script
└── hardhat.config.ts            # Hardhat configuration
```

## 🔍 Oracle Implementation Analysis

### 1. Vulnerable Oracle (PriceOracle.sol)

**Problem**: Uses immediate spot prices from AMM pools
```solidity
function getPriceInWETH(address token) external view returns (uint256) {
    // Direct price from AMM pool - easily manipulated
    return getPriceFromAMM(token);
}
```

**Vulnerabilities**:
- Single point of failure (AMM pool)
- No time-based averaging
- Susceptible to flash loan attacks
- Price can be manipulated with large trades

### 2. Secure Oracle (PriceOracleV2.sol) - TWAP Implementation

**Solution**: Time-Weighted Average Price (TWAP)
```solidity
function getPriceInWETH(address token) external view returns (uint256) {
    // Uses TWAP over specified time window
    return calculateTWAP(token, TWAP_WINDOW);
}
```

**Security Features**:
- **Time averaging**: Prices averaged over 12+ hours
- **Manipulation resistance**: Large trades have limited immediate impact
- **Multiple data points**: Uses historical price data
- **Update frequency control**: Prevents rapid price changes

## 🧪 Test Cases Demonstration

### Test 1: Successful Oracle Attack
```bash
npm test --grep "Attacker can exploit the crypto to gain profit"
```
- Shows how an attacker manipulates BAR token price
- Demonstrates borrowing more than collateral value
- Proves the vulnerability of spot price oracles

### Test 2: TWAP Oracle Protection
```bash
npm test --grep "Attacker cannot gain profit with the price oracle v2"
```
- Uses PriceOracleV2 with TWAP implementation
- Shows how time-averaging prevents manipulation
- Demonstrates the attacker's transaction fails

### Test 3: Normal Lending Operations
```bash
npm test --grep "A user can borrow asset after deposit"
```
- Shows legitimate lending/borrowing functionality
- Demonstrates proper collateralization requirements
- Tests interest rate calculations

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation
```bash
npm install
```

### Compile Contracts
```bash
npm run compile
```

### Run All Tests
```bash
npm test
```

### Run Specific Attack Test
```bash
# Oracle attack demonstration
npm test --grep "Attacker can exploit"

# TWAP protection demonstration  
npm test --grep "Attacker cannot gain profit"
```

### Deploy to Local Network
```bash
# Terminal 1: Start local node
npm run node

# Terminal 2: Deploy contracts
npm run deploy:local
```

## 🔧 Key Components

### AssetPool Contract
- **Lending/Borrowing**: Users can deposit assets and borrow against them
- **Collateralization**: Maintains loan-to-value ratios
- **Interest Rates**: Dynamic rates based on utilization
- **Liquidation**: Automated liquidation of undercollateralized positions

### Price Oracle System
- **PriceOracle**: Vulnerable spot price oracle
- **PriceOracleV2**: Secure TWAP-based oracle
- **Price Updates**: Regular price feed updates
- **Manipulation Detection**: Built-in protection mechanisms

### AMM Integration
- **DEX Router**: Uniswap-style automated market maker
- **Liquidity Pools**: Token pair trading pools
- **Price Discovery**: Market-based price determination

## 🛡️ Security Considerations

### Oracle Attack Mitigation
1. **Use TWAP oracles** instead of spot prices
2. **Implement price deviation checks** to detect manipulation
3. **Use multiple price sources** for redundancy
4. **Add circuit breakers** for extreme price movements
5. **Implement time delays** for large price changes

### Best Practices
- Regular oracle updates and monitoring
- Multiple independent price feeds
- Circuit breakers for extreme market conditions
- Gradual price change limits
- Community governance for oracle parameters

## 📚 Learning Resources

- [Chainlink Oracle Documentation](https://docs.chain.link/)
- [TWAP Implementation Guide](https://uniswap.org/docs/v2/core-concepts/oracles/)
- [DeFi Security Best Practices](https://consensys.github.io/smart-contract-best-practices/)
- [Oracle Attack Case Studies](https://rekt.news/)

## 🤝 Contributing

This project is for demonstration purposes. Feel free to:
- Add more sophisticated attack vectors
- Implement additional oracle types
- Improve the TWAP algorithm
- Add more comprehensive tests

## 📄 License

See `SPDX-License-Identifier` in `*.sol` files for references.

---

**⚠️ Disclaimer**: This project is for demonstration/education purposes only. The contracts are not audited and should not be used in production environments.
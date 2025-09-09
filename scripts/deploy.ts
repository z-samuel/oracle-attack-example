import { ethers } from "hardhat";
import { Contract } from "ethers";

interface ContractList {
  name: string;
  factory: string;
}

interface ContractInstances {
  pairFactory?: Contract;
  ammRouter?: Contract;
  fooToken?: Contract;
  barToken?: Contract;
  wethToken?: Contract;
  shareDeployer?: Contract;
  priceOracle?: Contract;
  poolConf?: Contract;
  assetPool?: Contract;
}

async function main(): Promise<void> {
  const [deployer] = await ethers.getSigners();

  const contractList: ContractList[] = [
    // "Contract Name", "Contract Factory Name"
    { name: "Foo Token", factory: "GenericToken" },
    { name: "Bar Token", factory: "GenericToken" },
    { name: "Wrapped ETH", factory: "WETH" },
    { name: "Pair Factory", factory: "PairFactory" },
    { name: "AMM Router", factory: "AMMRouter" },
    { name: "Asset Pool Share Deployer", factory: "AssetPoolShareDeployer" },
    { name: "Price Oracle v2", factory: "PriceOracleV2" },
    { name: "Pool Configuration", factory: "PoolConfiguration" },
    { name: "Asset Pool", factory: "AssetPool" },
  ];

  const contracts: ContractInstances = {};

  // Deploying the smart contracts
  for (const { name, factory } of contractList) {
    const contractFactory = await ethers.getContractFactory(factory);
    let contract: Contract | undefined = undefined;

    switch (factory) {
      case "GenericToken":
        if (name === "Foo Token") {
          contracts.fooToken = contract = await contractFactory.deploy(
            "Foo Token",
            "FOO",
            ethers.parseEther("1000000"), // 1M tokens
            18
          );
        } else if (name === "Bar Token") {
          contracts.barToken = contract = await contractFactory.deploy(
            "Bar Token", 
            "BAR",
            ethers.parseEther("1000000"), // 1M tokens
            18
          );
        }
        break;
      case "PairFactory":
        contracts.pairFactory = contract = await contractFactory.deploy();
        break;
      case "WETH":
        contracts.wethToken = contract = await contractFactory.deploy();
        break;
      case "AMMRouter":
        contracts.ammRouter = contract = await contractFactory.deploy(
          contracts.pairFactory!.target,
          contracts.wethToken!.target,
        );
        break;
      case "AssetPoolShareDeployer":
        contracts.shareDeployer = contract = await contractFactory.deploy();
        break;
      case "PriceOracleV2":
        contracts.priceOracle = contract = await contractFactory.deploy(
          contracts.pairFactory!.target,
          contracts.wethToken!.target,
          60,
          5
        );
        break;
      case "AssetPool":
        contracts.assetPool = contract = await contractFactory.deploy(
          contracts.shareDeployer!.target,
          contracts.priceOracle!.target
        );
        break;
      case "PoolConfiguration":
        contracts.poolConf = contract = await contractFactory.deploy(
          "10000000000000000", // baseBorrowRate = 1%
          "90000000000000000", // optimalSpan = 9%
          "600000000000000000", // excessSpan = 60%
          "900000000000000000", // optimalUtilizationRate = 90%
          "800000000000000000", // collateralRate = 80%
          "1050000000000000000" // liquidationBonusRate = 105%
        );
        break;
      default:
        contract = await contractFactory.deploy();
    }
    
    // Wait for deployment to complete and log address
    if (contract) {
      await contract.waitForDeployment();
      console.log(`${name} Contract Address:`, await contract.getAddress());
    }
  }

  const tokens = [contracts.wethToken, contracts.fooToken, contracts.barToken];
  for (const token of tokens) {
    if (!token) continue;

    // Set allowance of token for AMM Router
    await token.approve(
      contracts.ammRouter!.target,
      "1000000000000000000000000000"
    );

    if (token !== contracts.wethToken) {
      // Create token pair TOKEN/WETH and supply 10 TOKENs and 1 WETH as initial liquidity.
      await contracts.ammRouter!.addLiquidityETH(
        token.target,
        "10000000000000000000",
        0,
        0,
        deployer.address,
        Math.floor(Date.now() / 1000) + 10000,
        { value: "1000000000000000000" }
      );
      console.log(`Liquidity pool for ${await token.symbol()}/WETH created`);
    }

    // Create asset pools for crypto loan and
    await contracts.assetPool!.initPool(
      token.target,
      contracts.poolConf!.target
    );

    // set them to active (1)
    await contracts.assetPool!.setPoolStatus(token.target, 1);
    console.log(`Asset Pool for ${await token.symbol()} is configured`);
  }

  console.log("Deployer: ", deployer.address);
  console.log(
    "Deployer ETH balance: ",
    (await ethers.provider.getBalance(deployer.address)).toString()
  );
}

// We recommend this pattern to be able to use async/await everywhere
// and properly handle errors.
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

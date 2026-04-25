// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import {ReputationRegistry} from "../src/ReputationRegistry.sol";

contract DeployReputation is Script {
    function run() external returns (ReputationRegistry registry) {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(pk);
        registry = new ReputationRegistry();
        vm.stopBroadcast();
        console2.log("ReputationRegistry deployed at:", address(registry));
    }
}

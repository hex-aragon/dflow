// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {ReputationRegistry} from "../src/ReputationRegistry.sol";

contract ReputationRegistryTest is Test {
    ReputationRegistry registry;
    address seller = address(0xBEEF);
    address buyer = address(0xCAFE);

    function setUp() public {
        registry = new ReputationRegistry();
    }

    function test_RecordIncrementsCountAndVolume() public {
        vm.prank(buyer);
        registry.recordInteraction(seller, 10_000, bytes32(uint256(1)));
        vm.prank(buyer);
        registry.recordInteraction(seller, 25_000, bytes32(uint256(2)));

        (uint64 c, uint128 v) = registry.getReputation(seller);
        assertEq(c, 2);
        assertEq(v, 35_000);
    }

    function test_RevertsOnZeroSeller() public {
        vm.expectRevert(bytes("zero seller"));
        registry.recordInteraction(address(0), 1, bytes32(0));
    }

    function test_RevertsOnZeroAmount() public {
        vm.expectRevert(bytes("zero amount"));
        registry.recordInteraction(seller, 0, bytes32(0));
    }

    function test_EmitsEventWithCumulative() public {
        vm.expectEmit(true, true, false, true);
        emit ReputationRegistry.InteractionRecorded(
            buyer, seller, 5_000, bytes32(uint256(7)), 1, 5_000
        );
        vm.prank(buyer);
        registry.recordInteraction(seller, 5_000, bytes32(uint256(7)));
    }
}

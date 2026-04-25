// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title ReputationRegistry
 * @notice Minimal ERC-8004 (Trustless Agents) Reputation Registry shape:
 *         each completed interaction with an agent (here: a seller agent
 *         wallet) is recorded on-chain by the buyer. The aggregate count
 *         and USDC volume make a publicly verifiable trust signal.
 *
 *         This is intentionally permissionless — anyone can record a
 *         feedback entry referencing a payment they claim to have made.
 *         Front-ends should cross-check the referenced tx hash before
 *         displaying. For a real ERC-8004 deployment, callers would be
 *         resolved through an Identity Registry; we omit that here.
 */
contract ReputationRegistry {
    struct AgentStats {
        uint64 interactionCount;
        uint128 totalVolumeUsdc6; // USDC has 6 decimals
    }

    mapping(address agent => AgentStats) private _stats;

    event InteractionRecorded(
        address indexed buyer,
        address indexed sellerAgent,
        uint128 amountUsdc6,
        bytes32 paymentTxHash,
        uint64 newCount,
        uint128 newVolume
    );

    /// @notice Record a completed interaction with `sellerAgent`.
    /// @param sellerAgent The agent (seller) wallet that received payment.
    /// @param amountUsdc6 The USDC amount in 6-decimal native units.
    /// @param paymentTxHash The Base Sepolia tx hash of the USDC transfer
    ///        (informational; not enforced on-chain in this minimal version).
    function recordInteraction(
        address sellerAgent,
        uint128 amountUsdc6,
        bytes32 paymentTxHash
    ) external {
        require(sellerAgent != address(0), "zero seller");
        require(amountUsdc6 > 0, "zero amount");
        AgentStats storage s = _stats[sellerAgent];
        s.interactionCount += 1;
        s.totalVolumeUsdc6 += amountUsdc6;
        emit InteractionRecorded(
            msg.sender,
            sellerAgent,
            amountUsdc6,
            paymentTxHash,
            s.interactionCount,
            s.totalVolumeUsdc6
        );
    }

    function getReputation(address agent)
        external
        view
        returns (uint64 interactionCount, uint128 totalVolumeUsdc6)
    {
        AgentStats memory s = _stats[agent];
        return (s.interactionCount, s.totalVolumeUsdc6);
    }
}

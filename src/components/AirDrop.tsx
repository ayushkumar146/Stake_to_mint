import { useState } from "react";
import { Connection, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";

export default function AirdropPage() {
    const wallet = useWallet();
    const [loading, setLoading] = useState(false);

    const connection = new Connection("https://api.devnet.solana.com");

    const airdropSol = async () => {
        if (!wallet.publicKey) return alert("Connect wallet first!");

        try {
            setLoading(true);

            const sig = await connection.requestAirdrop(
                wallet.publicKey,
                1 * LAMPORTS_PER_SOL
            );

            await connection.confirmTransaction(sig);

            alert("Airdrop Successful!");
        } catch (err) {
            console.error(err);
            alert("Airdrop failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h1>Airdrop SOL (Devnet)</h1>

            {wallet.connected ? (
                <button onClick={airdropSol} disabled={loading}>
                    {loading ? "Airdropping..." : "Airdrop 1 SOL"}
                </button>
            ) : (
                <p>Please connect your wallet first</p>
            )}
        </div>
    );
}

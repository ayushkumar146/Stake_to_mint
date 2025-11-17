// src/pages/CreateMintPage.tsx
import { useState } from "react";
import {
  Connection,
  PublicKey,
  Keypair,
  SystemProgram,
  Transaction,
  clusterApiUrl,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
  createInitializeMintInstruction,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
  getAssociatedTokenAddress,
} from "@solana/spl-token";
import { useWallet } from "@solana/wallet-adapter-react";

/*
  CreateMintPage
  - creates a new SPL Mint (devnet)
  - creates the user's ATA for that mint
  - mints `initialSupply` tokens to user's ATA
  - shows mint address and ATA address

  IMPORTANT:
  - This example does NOT add token metadata (name/symbol/logo).
    Token Metadata (Metaplex) is an extra step.
  - For production you must handle secrets and authority securely.
*/

export default function CreateMint() {
  const wallet = useWallet();
  const [decimals, setDecimals] = useState<number>(9); // typical default
  const [initialSupply, setInitialSupply] = useState<number>(1000); // human units
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState<{
    mintAddress?: string;
    ataAddress?: string;
    message?: string;
  }>({});

  // devnet connection
  const connection = new Connection(clusterApiUrl("devnet"), "confirmed");

  const createMintAndMintToWallet = async () => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      alert("Connect Phantom wallet first");
      return;
    }

    setCreating(true);
    setResult({});

    try {
      // 1) Generate a new Keypair for the mint account (this will be the mint address)
      const mintKeypair = Keypair.generate();

      // 2) Build transaction to:
      //    a) create account for mint (SystemProgram.createAccount)
      //    b) initialize mint (createInitializeMintInstruction)
      const rentExemption = await connection.getMinimumBalanceForRentExemption(MINT_SIZE);

      const createAccountIx = SystemProgram.createAccount({
        fromPubkey: wallet.publicKey,
        newAccountPubkey: mintKeypair.publicKey,
        space: MINT_SIZE,
        lamports: rentExemption,
        programId: TOKEN_PROGRAM_ID,
      });

      // mint authority & freeze authority will be the connected wallet
      const mintAuthority = wallet.publicKey;
      const freezeAuthority = wallet.publicKey;

      const initMintIx = createInitializeMintInstruction(
        mintKeypair.publicKey, // mint pubkey
        decimals,              // decimals
        mintAuthority,         // mint authority
        freezeAuthority,       // freeze authority (optional)
        TOKEN_PROGRAM_ID
      );

      const tx = new Transaction().add(createAccountIx, initMintIx);

      // recent blockhash + feePayer
      const { blockhash } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.feePayer = wallet.publicKey;

      // 3) Partially sign with the new mint keypair (so the mint account creation is signed)
      tx.partialSign(mintKeypair);

      // 4) Let Phantom sign the transaction (fee payer & authorities)
      const signedTx = await wallet.signTransaction(tx);

      // 5) Send the transaction
      const raw = signedTx.serialize();
      const txid = await connection.sendRawTransaction(raw);
      // confirm it (using new API)
      await connection.confirmTransaction({
        signature: txid,
        ...await connection.getLatestBlockhash(),
      });

      // 6) Create (or get) associated token account (ATA) for the user for this mint
      const userATA = await getAssociatedTokenAddress(
        mintKeypair.publicKey,
        wallet.publicKey
      );

      // Instruction to create ATA if missing
      const createATAIx = createAssociatedTokenAccountInstruction(
        wallet.publicKey, // payer
        userATA,
        wallet.publicKey, // owner of ATA
        mintKeypair.publicKey,
        TOKEN_PROGRAM_ID
      );

      // 7) Mint `initialSupply` tokens to the user's ATA
      // amount must be scaled to decimals: realAmount = initialSupply * (10 ** decimals)
      const scaledAmount = BigInt(initialSupply) * BigInt(10 ** decimals);

      const mintToIx = createMintToInstruction(
        mintKeypair.publicKey,
        userATA,
        wallet.publicKey, // mint authority
        Number(scaledAmount), // WARNING: createMintToInstruction accepts number; for very large amounts you may need different approach
        [],
        TOKEN_PROGRAM_ID
      );

      const tx2 = new Transaction().add(createATAIx, mintToIx);
      const { blockhash: bh2 } = await connection.getLatestBlockhash();
      tx2.recentBlockhash = bh2;
      tx2.feePayer = wallet.publicKey;

      // Phantom signs tx2 (mint authority & payer)
      const signedTx2 = await wallet.signTransaction(tx2);

      const raw2 = signedTx2.serialize();
      const txid2 = await connection.sendRawTransaction(raw2);
      await connection.confirmTransaction({
        signature: txid2,
        ...await connection.getLatestBlockhash(),
      });

      setResult({
        mintAddress: mintKeypair.publicKey.toBase58(),
        ataAddress: userATA.toBase58(),
        message: `Minted ${initialSupply} tokens (decimals=${decimals}) to your ATA.`,
      });
    } catch (err) {
      console.error("Failed to create mint:", err);
      setResult({ message: "Failed: " + (err as Error).message });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>Create & Mint SPL Token (Devnet)</h1>

      <p>
        <b>Important:</b> This creates a bare SPL mint (no metadata). To attach name/symbol/logo you must use the Token Metadata (Metaplex) program — that's a separate step.
      </p>

      <div style={{ marginTop: 12 }}>
        <label>
          Decimals:&nbsp;
          <input
            type="number"
            min={0}
            max={9}
            value={decimals}
            onChange={(e) => setDecimals(Number(e.target.value))}
            style={{ width: 80 }}
          />
        </label>
      </div>

      <div style={{ marginTop: 12 }}>
        <label>
          Initial supply (human units):&nbsp;
          <input
            type="number"
            min={1}
            value={initialSupply}
            onChange={(e) => setInitialSupply(Number(e.target.value))}
            style={{ width: 120 }}
          />
        </label>
      </div>

      <div style={{ marginTop: 18 }}>
        <button onClick={createMintAndMintToWallet} disabled={creating}>
          {creating ? "Creating..." : "Create Mint & Mint Tokens"}
        </button>
      </div>

      {result.mintAddress && (
        <div style={{ marginTop: 18 }}>
          <p><b>Mint Address:</b> {result.mintAddress}</p>
          <p><b>Your ATA:</b> {result.ataAddress}</p>
          <p>{result.message}</p>
        </div>
      )}

      {result.message && !result.mintAddress && (
        <div style={{ marginTop: 12, color: "red" }}>{result.message}</div>
      )}
    </div>
  );
}

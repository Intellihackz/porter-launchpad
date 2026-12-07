import {
  createPublicClient,
  createWalletClient,
  custom,
  defineChain,
  formatEther,
  http,
  parseEther,
  parseEventLogs,
  stringToHex,
  zeroAddress,
  zeroHash,
  type Address,
  type Hex,
} from 'viem';
import factoryAbi from '../abi/LaunchFactory.json';

// ERC-8021 builder attribution suffix for builder code "zed" (Attribution.toDataSuffix({ codes: ["zed"] }))
export const ELYSIUM_BUILDER_DATA_SUFFIX: Hex =
  '0x7a6564030080218021802180218021802180218021';

export const MONTRA_API = 'https://api.montramarkets.xyz';
export const ELYSIUM_RPC = 'https://rpc.montramarkets.xyz';
export const ELYSIUM_REGISTRY: Address = '0xF1E2FA75422F889e565F3142bdbf60B28dce2aa7';

export const elysiumChain = defineChain({
  id: 99901,
  name: 'Elysium',
  nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
  rpcUrls: {
    default: { http: [ELYSIUM_RPC] },
  },
});

const registryAbi = [
  {
    type: 'function',
    name: 'get',
    stateMutability: 'view',
    inputs: [{ name: 'key', type: 'bytes32' }],
    outputs: [{ type: 'address' }],
  },
] as const;

export const elysiumClient = createPublicClient({
  chain: elysiumChain,
  transport: http(ELYSIUM_RPC),
});

export interface ElysiumConfigRow {
  id: bigint;
  moduleSetId: bigint;
  quote: Address;
  isNativeQuote: boolean;
  baseSupply: bigint;
  totalFeePips: number;
  enabled: boolean;
  hook: Address;
}

export interface ElysiumFactoryInfo {
  factory: Address;
  launchFee: bigint;
  launchFeeFormatted: string;
  configs: ElysiumConfigRow[];
}

export async function fetchElysiumFactoryInfo(): Promise<ElysiumFactoryInfo> {
  const factory = await elysiumClient.readContract({
    address: ELYSIUM_REGISTRY,
    abi: registryAbi,
    functionName: 'get',
    args: [stringToHex('factory', { size: 32 })],
  });

  const [countRaw, launchFeeRaw] = await Promise.all([
    elysiumClient.readContract({
      address: factory,
      abi: factoryAbi,
      functionName: 'configCount',
    }),
    elysiumClient.readContract({
      address: factory,
      abi: factoryAbi,
      functionName: 'launchFee',
    }),
  ]);

  const count = Number(countRaw as bigint);
  const launchFee = launchFeeRaw as bigint;
  const configs: ElysiumConfigRow[] = [];

  for (let i = 0; i < count; i++) {
    const id = BigInt(i);
    const row = (await elysiumClient.readContract({
      address: factory,
      abi: factoryAbi,
      functionName: 'getConfig',
      args: [id],
    })) as {
      moduleSetId: bigint;
      quote: Address;
      baseSupply: bigint;
      totalFeePips: number;
      enabled: boolean;
      exists: boolean;
    };

    if (!row.exists || !row.enabled) continue;

    const moduleSet = (await elysiumClient.readContract({
      address: factory,
      abi: factoryAbi,
      functionName: 'getModuleSet',
      args: [row.moduleSetId],
    })) as { hook: Address };

    configs.push({
      id,
      moduleSetId: row.moduleSetId,
      quote: row.quote,
      isNativeQuote: row.quote.toLowerCase() === zeroAddress,
      baseSupply: row.baseSupply,
      totalFeePips: Number(row.totalFeePips),
      enabled: row.enabled,
      hook: moduleSet.hook,
    });
  }

  return {
    factory,
    launchFee,
    launchFeeFormatted: formatEther(launchFee),
    configs,
  };
}

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

function getEthereumProvider(): Eip1193Provider {
  const eth = (window as Window & { ethereum?: Eip1193Provider }).ethereum;
  if (!eth) {
    throw new Error('No EVM wallet detected (install MetaMask, Rabby, or Coinbase Wallet).');
  }
  return eth;
}

export async function connectElysiumWallet(): Promise<Address> {
  const eth = getEthereumProvider();
  const accounts = (await eth.request({ method: 'eth_requestAccounts' })) as Address[];
  if (!accounts?.[0]) throw new Error('No account returned by wallet.');

  const chainIdHex = `0x${elysiumChain.id.toString(16)}`;
  try {
    await eth.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: chainIdHex }],
    });
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 4902) {
      await eth.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: chainIdHex,
            chainName: elysiumChain.name,
            nativeCurrency: elysiumChain.nativeCurrency,
            rpcUrls: [ELYSIUM_RPC],
          },
        ],
      });
    } else {
      throw err;
    }
  }

  return accounts[0];
}

async function generateFallbackLogoPng(ticker: string): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#111214';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#F5B700';
    ctx.font = 'bold 64px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ticker.replace(/^\$/, '').slice(0, 4) || 'TKN', 128, 128);
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate fallback logo PNG'));
    }, 'image/png');
  });
}

async function postMontra<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(body.error ?? res.statusText);
  }
  return body;
}

export interface ElysiumLaunchInput {
  account: Address;
  factory: Address;
  row: ElysiumConfigRow;
  launchFee: bigint;
  name: string;
  symbol: string;
  description: string;
  imageFile: File | null;
  firstBuyHype: string;
  socials: {
    website?: string;
    twitter?: string;
    telegram?: string;
    discord?: string;
  };
}

export interface ElysiumLaunchResult {
  tokenAddress: Address;
  poolId: Hex;
  txHash: Hex;
  firstBuyIn: bigint;
  firstBuyOut: bigint;
  imageUri: string;
  metadataUri: string;
}

export async function launchOnElysium(
  input: ElysiumLaunchInput,
): Promise<ElysiumLaunchResult> {
  const eth = getEthereumProvider();
  await connectElysiumWallet();

  // 1. Upload image (raw bytes) then metadata JSON to Montra API
  const imageBlob: Blob = input.imageFile ?? (await generateFallbackLogoPng(input.symbol));
  const contentType = input.imageFile?.type || 'image/png';

  const uploadedImg = await postMontra<{ uri: string }>(`${MONTRA_API}/api/metadata/image`, {
    method: 'POST',
    headers: { 'content-type': contentType },
    body: imageBlob,
  });

  const cleanSymbol = input.symbol.replace(/^\$/, '').trim().toUpperCase().slice(0, 10);
  const uploadedMeta = await postMontra<{ uri: string }>(`${MONTRA_API}/api/metadata`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: input.name.trim(),
      symbol: cleanSymbol,
      description: input.description.trim() || `${input.name.trim()} on Elysium`,
      image: uploadedImg.uri,
      website: input.socials.website?.trim() || undefined,
      twitter: input.socials.twitter?.trim() || undefined,
      telegram: input.socials.telegram?.trim() || undefined,
      discord: input.socials.discord?.trim() || undefined,
    }),
  });

  // 2. Build 12-field LaunchParams
  const saltBytes = new Uint8Array(32);
  crypto.getRandomValues(saltBytes);
  const salt = `0x${Array.from(saltBytes, (b) => b.toString(16).padStart(2, '0')).join('')}` as Hex;

  const firstBuyAmount = input.firstBuyHype.trim()
    ? parseEther(input.firstBuyHype.trim())
    : 0n;

  const params = {
    name: input.name.trim(),
    symbol: cleanSymbol,
    metadataURI: uploadedMeta.uri,
    profile: {
      logo: uploadedImg.uri,
      description: input.description.trim() || '',
      socials: {
        telegram: input.socials.telegram?.trim() || '',
        twitter: input.socials.twitter?.trim() || '',
        discord: input.socials.discord?.trim() || '',
        website: input.socials.website?.trim() || '',
        extra: '',
      },
    },
    configId: input.row.id,
    supply: 0n,
    salt,
    feeRecipients: [] as Address[],
    feeShares: [] as number[],
    firstBuyAmount,
    firstBuyMinOut: 0n,
    permit: {
      deadline: 0n,
      v: 0,
      r: zeroHash,
      s: zeroHash,
    },
  };

  const value = input.row.isNativeQuote
    ? input.launchFee + firstBuyAmount
    : input.launchFee;

  // 3. Simulate, writeContract, wait for receipt, parse TokenLaunched
  const { request } = await elysiumClient.simulateContract({
    address: input.factory,
    abi: factoryAbi,
    functionName: 'launch',
    args: [params],
    account: input.account,
    value,
    dataSuffix: ELYSIUM_BUILDER_DATA_SUFFIX,
  });

  const walletClient = createWalletClient({
    account: input.account,
    chain: elysiumChain,
    transport: custom(eth),
    dataSuffix: ELYSIUM_BUILDER_DATA_SUFFIX,
  });

  const txHash = await walletClient.writeContract(request);

  const receipt = await elysiumClient.waitForTransactionReceipt({ hash: txHash });
  const parsed = parseEventLogs({
    abi: factoryAbi,
    eventName: 'TokenLaunched',
    logs: receipt.logs,
  }) as unknown as Array<{
    args: {
      token: Address;
      poolId: Hex;
      firstBuyIn: bigint;
      firstBuyOut: bigint;
    };
  }>;

  const ev = parsed[0]?.args;
  if (!ev) {
    throw new Error('Launch confirmed, but TokenLaunched event was not found in logs.');
  }

  return {
    tokenAddress: ev.token,
    poolId: ev.poolId,
    txHash,
    firstBuyIn: ev.firstBuyIn,
    firstBuyOut: ev.firstBuyOut,
    imageUri: uploadedImg.uri,
    metadataUri: uploadedMeta.uri,
  };
}

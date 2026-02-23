export interface HyperscanContractData {
  is_self_destructed: boolean;
  file_path: string;
  source_code: string;
  deployed_bytecode: string;
  optimization_enabled: boolean;
  verified_twin_address_hash: string | null;
  is_verified: boolean;
  compiler_settings: {
    libraries: Record<string, any>;
    optimizer: {
      enabled: boolean;
      runs: number;
    };
    outputSelection: Record<string, any>;
  };
  optimization_runs: number;
  sourcify_repo_url: string | null;
  decoded_constructor_args: string | null;
  compiler_version: string;
  is_verified_via_verifier_alliance: boolean;
  verified_at: string;
  implementations: any[];
  proxy_type: string | null;
  external_libraries: any[];
  status: string;
  creation_bytecode: string;
  name: string;
  is_blueprint: boolean;
  license_type: string;
  is_fully_verified: boolean;
  is_verified_via_eth_bytecode_db: boolean;
  language: string;
  evm_version: string;
  can_be_visualized_via_sol2uml: boolean;
  is_verified_via_sourcify: boolean;
  additional_sources: any[];
  certified: boolean;
  abi: any[];
  is_changed_bytecode: boolean;
  is_partially_verified: boolean;
  constructor_args: string | null;
}

export interface ContractAnalysisResponse {
  isVerified: boolean;
  isUpgradable: boolean;
  contractData?: HyperscanContractData;
  error?: string;
}

export async function getContractFromHyperscan(
  address: string,
): Promise<ContractAnalysisResponse> {
  try {
    const response = await fetch(`/api/hyperscan/smart-contracts/${address}`, {
      headers: {
        accept: 'application/json',
      },
      method: 'GET',
    });

    if (response.status === 404) {
      return {
        isVerified: false,
        isUpgradable: false,
        error: 'Contract not found on Hyperscan',
      };
    }

    if (!response.ok) {
      return {
        isVerified: false,
        isUpgradable: false,
        error: `Hyperscan API error: ${response.status} ${response.statusText}`,
      };
    }

    const contractData: HyperscanContractData = await response.json();

    if (!contractData.is_verified) {
      return {
        isVerified: false,
        isUpgradable: false,
        error: 'Contract is not verified',
      };
    }

    const isUpgradable = contractData.proxy_type !== null;

    return {
      isVerified: true,
      isUpgradable,
      contractData,
    };
  } catch (error: any) {
    return {
      isVerified: false,
      isUpgradable: false,
      error: `Failed to fetch contract data: ${
        error?.message || 'Unknown error'
      }`,
    };
  }
}

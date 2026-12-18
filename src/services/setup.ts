import apiCommunity from '@/utils/communityApi';

export interface SetupStatusResponse {
  needsSetup: boolean;
}

export interface InitializeSetupPayload {
  firstName: string;
  lastName: string;
  identification: string;
  email: string;
  phoneNumber?: string;
  birthDate: string;
  gender: number;
  username: string;
  password: string;
  houseNumber?: string;
  neighborhoodName?: string;
  registerAsMemberAndPresident?: boolean;
  leadershipRole?: string;
  seedBaseCatalogs?: boolean;
  communityName?: string;
}

export interface InitializeSetupResponse {
  message: string;
  user: {
    userId: string;
    username: string;
    email: string | null;
  };
  memberId: string | null;
}

class SetupService {
  async getStatus(): Promise<SetupStatusResponse> {
    const { data } = await apiCommunity.get<SetupStatusResponse>('/setup/status');
    return data;
  }

  async initialize(
    payload: InitializeSetupPayload
  ): Promise<InitializeSetupResponse> {
    const { data } = await apiCommunity.post<InitializeSetupResponse>(
      '/setup/initialize',
      payload
    );
    return data;
  }
}

export const setupService = new SetupService();

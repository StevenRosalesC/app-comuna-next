import apiCommunity from '@/utils/communityApi';

export const PersonsReport = {
  /**
   * List all persons
   * @returns File type pdf
   */
  async listAllPersons(includeMembers: boolean = true) {
    const response = await apiCommunity.get('/reports/persons', {
      params: { includeMembers },
      responseType: 'blob'
    });
    return response.data;
  }
};

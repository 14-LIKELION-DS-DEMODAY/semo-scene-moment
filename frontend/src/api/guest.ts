import { api } from './client'

export const updateDefaultNickname = (defaultNickname: string) =>
  api<{ defaultNickname: string }>('/api/guests/me/nickname', {
    method: 'PATCH',
    body: { defaultNickname },
  })

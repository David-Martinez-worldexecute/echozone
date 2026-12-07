import type {Principal} from '../../core/contracts.ts';
export type StoredUser = Readonly<{userId: string; createdAt: number; disabledAt: number | null}>;
export type UserReader = Readonly<{findByUserId(userId: string): Promise<unknown>}>;
export type SelfUserView = Readonly<{userId: string; createdAt: string}>;
export type RevalidateUserPrincipal = () => Promise<Principal>;

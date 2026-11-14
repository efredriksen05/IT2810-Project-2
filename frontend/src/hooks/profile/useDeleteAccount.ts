import { gql } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import { useState } from "react";
import { useAuthStore } from "../../store/authStore";

const DELETE_ACCOUNT = gql`
  mutation DeleteAccount {
    deleteAccount
  }
`;

export function useDeleteAccount() {
  const [error, setError] = useState("");
  const [mutate, { loading: deleting }] = useMutation<{
    deleteAccount: boolean;
  }>(DELETE_ACCOUNT);

  async function deleteAccount(): Promise<boolean> {
    setError("");
    try {
      if (!useAuthStore.getState().token)
        throw new Error("You must be logged in");
      const { data } = await mutate();
      if (!data?.deleteAccount) throw new Error("Account was not deleted");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete account");
      return false;
    }
  }

  return { deleteAccount, deleting, error };
}


import type { Contest } from "./constants";
import { contestsApi } from "./contests";
import React, { createContext, useContext,  type ReactNode } from 'react';



interface ContestsContextType {

  getContestById: (id: string) => Promise<Contest | undefined>;
  joinContest: (id: string, referredByEmail?: string) => Promise<void>;
  createReferrer: (id: string, name: string, instagramHandle: string) => Promise<string>;
}

const ContestsContext = createContext<ContestsContextType | undefined>(undefined);


const ApiContestsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {

  const getContestById = async (id: string) => {
    const contest = await contestsApi.getById(id);
    return contest;
  };

  const joinContest = async (id: string, referredByEmail?: string) => {
    await contestsApi.joinContest(id, referredByEmail);
  }

  const createReferrer = async (id: string, name: string, instagramHandle: string) => {
    return contestsApi.createReferrer(id, name, instagramHandle);
  }


  return (
    <ContestsContext.Provider
      value={{
        getContestById,
        joinContest,
        createReferrer,
      }}
    >
      {children}
    </ContestsContext.Provider>
  );
};

export const ContestsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  return <ApiContestsProvider>{children}</ApiContestsProvider>
};

// eslint-disable-next-line react-refresh/only-export-components
export const useContests = (): ContestsContextType => {
  const context = useContext(ContestsContext);
  if (!context) {
    throw new Error('useContests must be used within a ContestsProvider');
  }
  return context;
};

import type { TournamentData } from "../types";

const STORAGE_KEY = "tournamentx_data";

export const initialData: TournamentData = {
  teams: [
    {
      id: "1",
      name: "Manchester City",
      shortName: "MCI",
      coach: "Pep Guardiola",
      country: "England"
    },
    {
      id: "2",
      name: "Liverpool",
      shortName: "LIV",
      coach: "Arne Slot",
      country: "England"
    },
    {
      id: "3",
      name: "Arsenal",
      shortName: "ARS",
      coach: "Mikel Arteta",
      country: "England"
    },
    {
      id: "4",
      name: "Chelsea",
      shortName: "CHE",
      coach: "Enzo Maresca",
      country: "England"
    }
  ],

  players: [
    { id: "1", name: "Erling Haaland", teamId: "1", position: "Forward", number: 9, age: 25, goals: 8 },
    { id: "2", name: "Phil Foden", teamId: "1", position: "Midfielder", number: 47, age: 25, goals: 4 },
    { id: "3", name: "Mohamed Salah", teamId: "2", position: "Forward", number: 11, age: 33, goals: 7 },
    { id: "4", name: "Virgil van Dijk", teamId: "2", position: "Defender", number: 4, age: 34, goals: 1 },
    { id: "5", name: "Bukayo Saka", teamId: "3", position: "Forward", number: 7, age: 24, goals: 5 },
    { id: "6", name: "Cole Palmer", teamId: "4", position: "Midfielder", number: 20, age: 23, goals: 6 }
  ],

  matches: [
    {
      id: "1",
      homeTeamId: "1",
      awayTeamId: "2",
      date: "2026-12-01",
      homeScore: 2,
      awayScore: 1,
      status: "Completed"
    },
    {
      id: "2",
      homeTeamId: "3",
      awayTeamId: "4",
      date: "2026-12-02",
      homeScore: 1,
      awayScore: 1,
      status: "Completed"
    },
    {
      id: "3",
      homeTeamId: "1",
      awayTeamId: "3",
      date: "2026-12-08",
      homeScore: 0,
      awayScore: 0,
      status: "Upcoming"
    },
    {
      id: "4",
      homeTeamId: "2",
      awayTeamId: "4",
      date: "2026-12-10",
      homeScore: 0,
      awayScore: 0,
      status: "Upcoming"
    }
  ]
};

export function loadData(): TournamentData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      return JSON.parse(saved) as TournamentData;
    }
  } catch {
    console.error("Could not load tournament data.");
  }

  return initialData;
}

export function saveData(data: TournamentData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetData(): void {
  localStorage.removeItem(STORAGE_KEY);
}
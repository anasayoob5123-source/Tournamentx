export interface Team {
  id: string;
  name: string;
  shortName: string;
  coach: string;
  country: string;
}

export interface Player {
  id: string;
  name: string;
  teamId: string;
  position: string;
  number: number;
  age: number;
  goals: number;
}

export interface Match {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  date: string;
  homeScore: number;
  awayScore: number;
  status: "Upcoming" | "Completed";
}

export interface TournamentData {
  teams: Team[];
  players: Player[];
  matches: Match[];
}

export interface Standing {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}
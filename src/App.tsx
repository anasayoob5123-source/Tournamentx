import { useEffect, useMemo, useState } from "react";

import type {
  Team,
  Player,
  Match,
  TournamentData,
  Standing
} from "./types";

import { initialData, loadData, saveData } from "./data/storage";

type Page =
  | "Dashboard"
  | "Teams"
  | "Players"
  | "Fixtures"
  | "Standings"
  | "Top Scorers";

type ModalType = "team" | "player" | "match" | null;

const createId = () => crypto.randomUUID();

export default function App() {
  const [data, setData] = useState<TournamentData>(loadData);
  const [page, setPage] = useState<Page>("Dashboard");
  const [modal, setModal] = useState<ModalType>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    saveData(data);
  }, [data]);

  const teamName = (id: string) =>
    data.teams.find(team => team.id === id)?.name ?? "Unknown team";

  // Calculate league table from completed matches
  const standings = useMemo(() => {
    const table: Standing[] = data.teams.map(team => ({
      teamId: team.id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0
    }));

    data.matches
      .filter(match => match.status === "Completed")
      .forEach(match => {
        const home = table.find(t => t.teamId === match.homeTeamId);
        const away = table.find(t => t.teamId === match.awayTeamId);

        if (!home || !away) return;

        home.played++;
        away.played++;

        home.goalsFor += match.homeScore;
        home.goalsAgainst += match.awayScore;

        away.goalsFor += match.awayScore;
        away.goalsAgainst += match.homeScore;

        if (match.homeScore > match.awayScore) {
          home.won++;
          away.lost++;
          home.points += 3;
        } else if (match.homeScore < match.awayScore) {
          away.won++;
          home.lost++;
          away.points += 3;
        } else {
          home.drawn++;
          away.drawn++;
          home.points++;
          away.points++;
        }
      });

    table.forEach(team => {
      team.goalDifference = team.goalsFor - team.goalsAgainst;
    });

    return table.sort(
      (a, b) =>
        b.points - a.points ||
        b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor
    );
  }, [data.teams, data.matches]);

  const completedMatches = data.matches.filter(
    match => match.status === "Completed"
  );

  const totalGoals = completedMatches.reduce(
    (sum, match) => sum + match.homeScore + match.awayScore,
    0
  );

  const topScorers = [...data.players].sort(
    (a, b) => b.goals - a.goals
  );

  const filteredTeams = data.teams.filter(team =>
    team.name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredPlayers = data.players.filter(player =>
    player.name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredMatches = data.matches.filter(match =>
    (
      teamName(match.homeTeamId) +
      teamName(match.awayTeamId)
    ).toLowerCase().includes(search.toLowerCase())
  );

  function openModal(type: ModalType, id: string | null = null) {
    setModal(type);
    setEditingId(id);
  }

  function closeModal() {
    setModal(null);
    setEditingId(null);
  }

  function saveTeam(form: HTMLFormElement) {
    const fd = new FormData(form);

    const team: Team = {
      id: editingId ?? createId(),
      name: String(fd.get("name")).trim(),
      shortName: String(fd.get("shortName")).trim().toUpperCase(),
      coach: String(fd.get("coach")).trim(),
      country: String(fd.get("place")).trim()
    };

    if (!team.name || !team.shortName) return;

    setData(current => ({
      ...current,
      teams: editingId
        ? current.teams.map(t => t.id === editingId ? team : t)
        : [...current.teams, team]
    }));

    closeModal();
  }

  function savePlayer(form: HTMLFormElement) {
    const fd = new FormData(form);

    const player: Player = {
      id: editingId ?? createId(),
      name: String(fd.get("name")).trim(),
      teamId: String(fd.get("teamId")),
      position: String(fd.get("position")),
      number: Number(fd.get("number")),
      age: Number(fd.get("age")),
      goals: Number(fd.get("goals"))
    };

    if (!player.name || !player.teamId) return;

    setData(current => ({
      ...current,
      players: editingId
        ? current.players.map(p => p.id === editingId ? player : p)
        : [...current.players, player]
    }));

    closeModal();
  }

  function saveMatch(form: HTMLFormElement) {
    const fd = new FormData(form);

    const homeTeamId = String(fd.get("homeTeamId"));
    const awayTeamId = String(fd.get("awayTeamId"));

    if (homeTeamId === awayTeamId) {
      alert("Please select two different teams.");
      return;
    }

    const match: Match = {
      id: editingId ?? createId(),
      homeTeamId,
      awayTeamId,
      date: String(fd.get("date")),
      homeScore: Number(fd.get("homeScore") || 0),
      awayScore: Number(fd.get("awayScore") || 0),
      status: String(fd.get("status")) as Match["status"]
    };

    setData(current => ({
      ...current,
      matches: editingId
        ? current.matches.map(m => m.id === editingId ? match : m)
        : [...current.matches, match]
    }));

    closeModal();
  }

  function deleteTeam(id: string) {
    const used = data.players.some(p => p.teamId === id) ||
      data.matches.some(m => m.homeTeamId === id || m.awayTeamId === id);

    if (used) {
      alert("Remove this team's players and matches before deleting it.");
      return;
    }

    if (!confirm("Delete this team?")) return;

    setData(current => ({
      ...current,
      teams: current.teams.filter(t => t.id !== id)
    }));
  }

  function deletePlayer(id: string) {
    if (!confirm("Delete this player?")) return;

    setData(current => ({
      ...current,
      players: current.players.filter(p => p.id !== id)
    }));
  }

  function deleteMatch(id: string) {
    if (!confirm("Delete this match?")) return;

    setData(current => ({
      ...current,
      matches: current.matches.filter(m => m.id !== id)
    }));
  }

  function resetDemo() {
    if (!confirm("Restore the original demo data?")) return;
    setData(initialData);
    setSearch("");
  }

  const navItems: Page[] = [
    "Dashboard",
    "Teams",
    "Players",
    "Fixtures",
    "Standings",
    "Top Scorers"
  ];

  const currentTeam = editingId
    ? data.teams.find(t => t.id === editingId)
    : undefined;

  const currentPlayer = editingId
    ? data.players.find(p => p.id === editingId)
    : undefined;

  const currentMatch = editingId
    ? data.matches.find(m => m.id === editingId)
    : undefined;

  return (
    <div className="app">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">7s</div>
          <div>
            <h2>Local TournamentX</h2>
            <small>Sevens Management</small>
          </div>
        </div>

        <p className="nav-heading">MENU</p>

        <nav>
          {navItems.map(item => (
            <button
              key={item}
              className={page === item ? "nav-link active" : "nav-link"}
              onClick={() => {
                setPage(item);
                setMenuOpen(false);
                setSearch("");
              }}
            >
              <span>{getIcon(item)}</span>
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <p>SEVENS FOOTBALL</p>
          <small>Local tournament</small>
          <button className="reset-button" onClick={resetDemo}>
            Reset demo data
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>
            ☰
          </button>

          <div>
            <small>Workspace / {page}</small>
            <h1>{page}</h1>
          </div>

          <div className="top-profile">
            <span>⚽</span>
            <div>
              <b>Admin</b>
              <small>Administrator</small>
            </div>
          </div>
        </header>

        {page === "Dashboard" && (
          <>
            <section className="welcome">
              <div>
                <h2>Welcome to 7s Tournament⚽</h2>
                <p>Manage your football tournament from one place.</p>
              </div>
              <button className="primary" onClick={() => openModal("match")}>
                + Add fixture
              </button>
            </section>

            <div className="stats">
              <Stat label="Total Teams" value={data.teams.length} icon="🏆" />
              <Stat label="Total Players" value={data.players.length} icon="👥" />
              <Stat label="Matches Played" value={completedMatches.length} icon="⚽" />
              <Stat label="Total Goals" value={totalGoals} icon="🥅" />
            </div>

            <section className="panel">
              <div className="panel-title">
                <div>
                  <h3>Recent fixtures</h3>
                  <p>Latest matches in your tournament</p>
                </div>
                <button className="link-button" onClick={() => setPage("Fixtures")}>
                  View all →
                </button>
              </div>

              <MatchList
                matches={[...data.matches].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)}
                teamName={teamName}
                editMatch={id => openModal("match", id)}
                deleteMatch={deleteMatch}
              />
            </section>

            <section className="panel">
              <div className="panel-title">
                <div>
                  <h3>League leaders</h3>
                  <p>Current standings</p>
                </div>
                <button className="link-button" onClick={() => setPage("Standings")}>
                  Full table →
                </button>
              </div>

              <StandingTable standings={standings.slice(0, 5)} teamName={teamName}/>
            </section>
          </>
        )}

        {page === "Teams" && (
          <>
            <PageTools
              text="Manage the teams participating in your tournament."
              button="Add team"
              onClick={() => openModal("team")}
              search={search}
              setSearch={setSearch}
            />

            <section className="team-grid">
              {filteredTeams.map(team => (
                <article className="team-card" key={team.id}>
                  <div className="team-logo">{team.shortName.slice(0, 3)}</div>
                  <h3>{team.name}</h3>
                  <p>{team.country}</p>
                  <div className="team-details">
                    <span>Coach</span>
                    <b>{team.coach || "Not assigned"}</b>
                  </div>
                  <div className="actions">
                    <button onClick={() => openModal("team", team.id)}>Edit</button>
                    <button className="delete" onClick={() => deleteTeam(team.id)}>Delete</button>
                  </div>
                </article>
              ))}
            </section>

            {filteredTeams.length === 0 && <Empty text="No teams found."/>}
          </>
        )}

        {page === "Players" && (
          <>
            <PageTools
              text="Manage player profiles and goal statistics."
              button="Add player"
              onClick={() => openModal("player")}
              search={search}
              setSearch={setSearch}
            />

            <section className="panel">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>PLAYER</th>
                      <th>TEAM</th>
                      <th>POSITION</th>
                      <th>NUMBER</th>
                      <th>AGE</th>
                      <th>GOALS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPlayers.map(player => (
                      <tr key={player.id}>
                        <td><b>{player.name}</b></td>
                        <td>{teamName(player.teamId)}</td>
                        <td>{player.position}</td>
                        <td>#{player.number}</td>
                        <td>{player.age}</td>
                        <td><b className="goal-number">{player.goals}</b></td>
                        <td>
                          <button className="table-action" onClick={() => openModal("player", player.id)}>Edit</button>
                          <button className="table-action delete" onClick={() => deletePlayer(player.id)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredPlayers.length === 0 && <Empty text="No players found."/>}
            </section>
          </>
        )}

        {page === "Fixtures" && (
          <>
            <PageTools
              text="Schedule matches and update scores."
              button="Add fixture"
              onClick={() => openModal("match")}
              search={search}
              setSearch={setSearch}
            />

            <section className="panel">
              <MatchList
                matches={filteredMatches}
                teamName={teamName}
                editMatch={id => openModal("match", id)}
                deleteMatch={deleteMatch}
              />
            </section>
          </>
        )}

        {page === "Standings" && (
          <section className="panel">
            <div className="panel-title">
              <div>
                <h3>League standings</h3>
                <p>Automatically calculated from completed matches.</p>
              </div>
              <span className="live-tag">● Updated</span>
            </div>
            <StandingTable standings={standings} teamName={teamName}/>
          </section>
        )}

        {page === "Top Scorers" && (
          <section className="panel">
            <div className="panel-title">
              <div>
                <h3>Golden Boot leaderboard</h3>
                <p>Players ranked by their recorded goals.</p>
              </div>
            </div>
            <div className="scorer-list">
              {topScorers.map((player, index) => (
                <div className="scorer-row" key={player.id}>
                  <div className="rank">{index + 1}</div>
                  <div className="player-avatar">{player.name.charAt(0)}</div>
                  <div className="scorer-info">
                    <b>{player.name}</b>
                    <small>{teamName(player.teamId)} · {player.position}</small>
                  </div>
                  <strong>{player.goals} <small>GOALS</small></strong>
                </div>
              ))}
              {topScorers.length === 0 && <Empty text="No players have been added yet."/>}
            </div>
            <p className="note">Player goals are entered manually when creating or editing a player.</p>
          </section>
        )}
      </main>

      {modal && (
        <div className="modal-backdrop" onMouseDown={e => {
          if (e.target === e.currentTarget) closeModal();
        }}>
          <div className="modal">
            <div className="modal-header">
              <h2>
                {editingId ? "Edit" : "Add"}{" "}
                {modal === "team" ? "Team" : modal === "player" ? "Player" : "Fixture"}
              </h2>
              <button onClick={closeModal}>×</button>
            </div>

            {modal === "team" && (
              <form onSubmit={e => {
                e.preventDefault();
                saveTeam(e.currentTarget);
              }}>
                <Field label="Team name" name="name" defaultValue={currentTeam?.name}/>
                <Field label="Short name" name="shortName" defaultValue={currentTeam?.shortName}/>
                <Field label="Coach name" name="coach" defaultValue={currentTeam?.coach}/>
                <Field label="place" name="place" defaultValue={currentTeam?.country}/>
                <ModalButtons close={closeModal}/>
              </form>
            )}

            {modal === "player" && (
              <form onSubmit={e => {
                e.preventDefault();
                savePlayer(e.currentTarget);
              }}>
                <Field label="Player name" name="name" defaultValue={currentPlayer?.name}/>
                <label className="form-field">
                  Team
                  <select name="teamId" defaultValue={currentPlayer?.teamId ?? ""} required>
                    <option value="">Select team</option>
                    {data.teams.map(team => (
                      <option key={team.id} value={team.id}>{team.name}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  Position
                  <select name="position" defaultValue={currentPlayer?.position ?? "Forward"}>
                    <option>Goalkeeper</option>
                    <option>Defender</option>
                    <option>Midfielder</option>
                    <option>Forward</option>
                  </select>
                </label>
                <Field label="Jersey number" name="number" type="number" defaultValue={currentPlayer?.number ?? 1}/>
                <Field label="Age" name="age" type="number" defaultValue={currentPlayer?.age ?? 18}/>
                <Field label="Goals" name="goals" type="number" defaultValue={currentPlayer?.goals ?? 0}/>
                <ModalButtons close={closeModal}/>
              </form>
            )}

            {modal === "match" && (
              <form onSubmit={e => {
                e.preventDefault();
                saveMatch(e.currentTarget);
              }}>
                <label className="form-field">
                  Home team
                  <select name="homeTeamId" defaultValue={currentMatch?.homeTeamId ?? ""} required>
                    <option value="">Select home team</option>
                    {data.teams.map(team => (
                      <option key={team.id} value={team.id}>{team.name}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  Away team
                  <select name="awayTeamId" defaultValue={currentMatch?.awayTeamId ?? ""} required>
                    <option value="">Select away team</option>
                    {data.teams.map(team => (
                      <option key={team.id} value={team.id}>{team.name}</option>
                    ))}
                  </select>
                </label>
                <Field label="Match date" name="date" type="date" defaultValue={currentMatch?.date ?? ""}/>
                <div className="score-fields">
                  <Field label="Home score" name="homeScore" type="number" defaultValue={currentMatch?.homeScore ?? 0}/>
                  <Field label="Away score" name="awayScore" type="number" defaultValue={currentMatch?.awayScore ?? 0}/>
                </div>
                <label className="form-field">
                  Match status
                  <select name="status" defaultValue={currentMatch?.status ?? "Upcoming"}>
                    <option>Upcoming</option>
                    <option>Completed</option>
                  </select>
                </label>
                <ModalButtons close={closeModal}/>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function getIcon(page: Page) {
  const icons: Record<Page, string> = {
    Dashboard: "▦",
    Teams: "♧",
    Players: "♙",
    Fixtures: "⚽",
    Standings: "▤",
    "Top Scorers": "★"
  };
  return icons[page];
}

function Stat({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function PageTools({
  text,
  button,
  onClick,
  search,
  setSearch
}: {
  text: string;
  button: string;
  onClick: () => void;
  search: string;
  setSearch: (value: string) => void;
}) {
  return (
    <div className="page-tools">
      <p>{text}</p>
      <div>
        <input
          className="search-box"
          placeholder="Search..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button className="primary" onClick={onClick}>+ {button}</button>
      </div>
    </div>
  );
}

function MatchList({
  matches,
  teamName,
  editMatch,
  deleteMatch
}: {
  matches: Match[];
  teamName: (id: string) => string;
  editMatch: (id: string) => void;
  deleteMatch: (id: string) => void;
}) {
  if (!matches.length) return <Empty text="No fixtures available. Add your first match."/>;
  return (
    <div className="match-list">
      {matches.map(match => (
        <div className="match-row" key={match.id}>
          <div className="match-date">
            <b>{match.date || "Date not set"}</b>
            <span>{match.status}</span>
          </div>
          <div className="match-team home">
            <b>{teamName(match.homeTeamId)}</b>
          </div>
          <div className="score">
            {match.status === "Completed"
              ? `${match.homeScore} - ${match.awayScore}`
              : "VS"}
          </div>
          <div className="match-team away">
            <b>{teamName(match.awayTeamId)}</b>
          </div>
          <div className="match-actions">
            <button onClick={() => editMatch(match.id)}>Edit</button>
            <button className="delete" onClick={() => deleteMatch(match.id)}>×</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function StandingTable({
  standings,
  teamName
}: {
  standings: Standing[];
  teamName: (id: string) => string;
}) {
  if (!standings.length) return <Empty text="Add teams to create a league table."/>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>POS</th>
            <th>TEAM</th>
            <th>P</th>
            <th>W</th>
            <th>D</th>
            <th>L</th>
            <th>GF</th>
            <th>GA</th>
            <th>GD</th>
            <th>PTS</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((team, index) => (
            <tr key={team.teamId}>
              <td><b>{index + 1}</b></td>
              <td><b>{teamName(team.teamId)}</b></td>
              <td>{team.played}</td>
              <td>{team.won}</td>
              <td>{team.drawn}</td>
              <td>{team.lost}</td>
              <td>{team.goalsFor}</td>
              <td>{team.goalsAgainst}</td>
              <td>{team.goalDifference}</td>
              <td><b className="points">{team.points}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number;
}) {
  return (
    <label className="form-field">
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={["name", "shortName", "date"].includes(name)}
        min={type === "number" ? 0 : undefined}
      />
    </label>
  );
}

function ModalButtons({ close }: { close: () => void }) {
  return (
    <div className="modal-buttons">
      <button type="button" className="secondary" onClick={close}>Cancel</button>
      <button type="submit" className="primary">Save</button>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="empty">{text}</div>;
}
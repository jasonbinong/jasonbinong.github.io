WITH fixtures AS (
 SELECT CAST(game_id AS INTEGER) AS game_id, competition_id AS league,home_club_id AS team
 FROM games WHERE season='2025' AND competition_id IN ('GB1','ES1','IT1','L1','FR1')
), teams AS (SELECT DISTINCT league,team FROM fixtures),
events AS (
 SELECT f.league,a.player_club_id AS team,a.player_id,a.player_name,a.game_id,a.minutes_played AS mins,a.goals,a.assists,0 AS starter
 FROM fixtures f JOIN appearances a USING(game_id)
 UNION ALL
 SELECT f.league,l.club_id,l.player_id,l.player_name,l.game_id,0,0,0,CAST(l.type='starting_lineup' AS INT)
 FROM fixtures f JOIN game_lineups l USING(game_id)
 UNION ALL
 SELECT t.league,t.team,p.player_id,p.name,NULL,0,0,0,0
 FROM teams t JOIN players p ON t.team=p.current_club_id WHERE p.last_season='2025'
), stints AS (
 SELECT league,team,player_id,max(player_name) AS fallback,count(DISTINCT game_id) AS squads,
 count(*) FILTER(WHERE mins>0) AS apps,sum(starter) AS starts,sum(mins) AS minutes,sum(goals) AS goals,sum(assists) AS assists
 FROM events GROUP BY league,team,player_id
)
SELECT s.player_id,coalesce(p.name,s.fallback),p.position,p.sub_position,p.country_of_citizenship,
 date_diff('year',p.date_of_birth,DATE '2026-06-30')-CAST(strftime(p.date_of_birth,'%m%d')>'0630' AS INT),
 p.foot,p.url,s.league,c.name,s.squads,s.apps,s.starts,s.minutes,s.goals,s.assists
FROM stints s LEFT JOIN players p USING(player_id) LEFT JOIN clubs c ON CAST(c.club_id AS INT)=s.team
ORDER BY s.player_id,s.minutes DESC,s.squads DESC,s.team

-- GoogleSQL. Source tables in the transferiq dataset.
WITH matches AS (
 SELECT a.player_id, a.player_club_id, a.date AS played, a.game_id,
        g.competition_id, CAST(g.season AS INT64) AS yr,
        a.minutes_played AS mins, a.goals, a.assists
 FROM transferiq.appearances a JOIN transferiq.games g ON a.game_id=CAST(g.game_id AS INT64)
 WHERE g.competition_id IN ('GB1','FR1','IT1','ES1','L1')
 AND CAST(g.season AS INT64) IN (2024,2025) AND a.minutes_played>0
), latest AS (
 SELECT player_id, player_club_id, competition_id FROM matches
 WHERE yr=2024 AND played<DATE '2025-06-01'
 QUALIFY ROW_NUMBER() OVER(PARTITION BY player_id ORDER BY played DESC,game_id DESC)=1
), prices AS (
 SELECT player_id, market_value_in_eur/1000000.0 AS value_m, date AS valued
 FROM transferiq.player_valuations WHERE date BETWEEN DATE '2024-12-01' AND DATE '2025-05-31'
 QUALIFY ROW_NUMBER() OVER(PARTITION BY player_id ORDER BY date DESC,market_value_in_eur DESC)=1
), totals AS (
 SELECT player_id, SUM(mins) AS minutes, SUM(goals) AS goals, SUM(assists) AS assists
 FROM matches WHERE yr=2024 AND played<DATE '2025-06-01'
 GROUP BY player_id HAVING SUM(mins)>=900
), pool AS (
 SELECT t.*, p.name AS player,p.sub_position AS role_name,c.name AS club,l.competition_id AS league,
 v.value_m,v.valued,2025-EXTRACT(YEAR FROM p.date_of_birth)-
 CASE WHEN EXTRACT(MONTH FROM p.date_of_birth)>6 OR
 (EXTRACT(MONTH FROM p.date_of_birth)=6 AND EXTRACT(DAY FROM p.date_of_birth)>1) THEN 1 ELSE 0 END AS age,
 90.0*(t.goals+t.assists)/t.minutes AS ga90
 FROM totals t JOIN latest l USING(player_id) JOIN prices v USING(player_id)
 JOIN transferiq.players p USING(player_id) JOIN transferiq.clubs c ON CAST(c.club_id AS INT64)=l.player_club_id
 WHERE p.sub_position IN ('Centre-Forward','Left Winger','Right Winger','Second Striker','Attacking Midfield')
 AND v.value_m>0
), ranked AS (
 SELECT *, 100*(0.7*PERCENT_RANK() OVER(ORDER BY ga90)
 +0.3*PERCENT_RANK() OVER(ORDER BY value_m DESC)) AS score
 FROM pool WHERE age BETWEEN 18 AND 25
), fees AS (
 SELECT player_id,transfer_fee/1000000.0 AS fee_m,to_club_name AS destination
 FROM transferiq.transfers WHERE transfer_date BETWEEN DATE '2025-06-01' AND DATE '2025-09-01'
 AND transfer_fee>0
 QUALIFY ROW_NUMBER() OVER(PARTITION BY player_id ORDER BY transfer_date,transfer_fee DESC,to_club_id)=1
), followup AS (
 SELECT player_id,SUM(mins) AS next_minutes, SUM(goals+assists) AS next_ga
 FROM matches WHERE yr=2025 GROUP BY player_id
)
SELECT r.*,f.fee_m,f.destination,n.next_minutes,n.next_ga
FROM ranked r LEFT JOIN fees f USING(player_id) LEFT JOIN followup n USING(player_id)
ORDER BY score DESC,r.player_id

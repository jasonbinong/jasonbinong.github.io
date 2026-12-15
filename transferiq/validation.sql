SELECT COUNT(*) AS players, COUNT(DISTINCT player_id) AS unique_players,
 COUNTIF(value_m<=20) AS shortlist,
 COUNTIF(value_m<=20 AND fee_m>0) AS fees,
 COUNTIF(value_m<=20 AND fee_m>20) AS over_budget
FROM transferiq.scouting_board

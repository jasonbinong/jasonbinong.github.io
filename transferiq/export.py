import duckdb,sys
db=duckdb.connect(sys.argv[1],read_only=True)
for table in ['appearances','games','players','player_valuations','clubs','transfers']:
    db.table(table).write_parquet(table+'.parquet')

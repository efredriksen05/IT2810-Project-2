# Benchmarks

To evaluate the scalability of Artex, we have implemented a performance benchmark that investigates how catalogue operations perform with a significantly larger dataset. The main objective is to evaluate the effectiveness of our MongoDB indexes and identify potential performance bottlenecks as the amount of stored artwork data increases.

## Running the Benchmark

Before running the benchmark make sure a `.env` file is configured accordingly to the [Enviorment Setup Guide](/docs/env_setup.md) in the `backend` directory. The benchmark evaluation can be run with the following command:

```
npm run benchmark:queries -- --setup --drop
```

This copies the collection 30 times into a separate `artex_benchmark` database (107,730 artworks), runs each request without and with the indexes, and deletes the copy afterwards.

## Results

All values in the table are presented as **without indexes → with indexes**, with execution times measured in milliseconds (ms).

| Request                  | Documents examined | Artwork query (ms) | Filter options (ms) |
| :----------------------- | -----------------: | -----------------: | ------------------: |
| Search one word          |      107,730 → 450 |            513 → 9 |          1,967 → 33 |
| Search two words         |      107,730 → 540 |           475 → 14 |          2,000 → 45 |
| Origin and time period   |    107,730 → 4,620 |           200 → 33 |         1,042 → 360 |
| Artists and year range   |    107,730 → 1,410 |           258 → 17 |         1,211 → 190 |
| Title A-Z, first page    |       107,730 → 12 |            211 → 8 |       2,172 → 2,053 |
| Artist Z-A, late page    |       107,730 → 12 |           421 → 41 |       2,194 → 2,034 |
| Art period, newest first |    107,730 → 3,420 |           164 → 20 |         1,041 → 394 |

The results demonstrate a significant improvement in database performance when using indexes. Across all tested scenarios, artwork query execution times were reduced by approximately 84–98%, while the number of documents examined was reduced by more than 95%.

### Measured results

`npm run benchmark:queries -- --setup --drop` in `backend` copies the collection 30 times into a separate `artex_benchmark` database (107,730 artworks), runs each request without and with the indexes, and deletes the copy afterwards. Times are the median of five runs. The retrieval of filter options also benefited considerably from indexing when search terms or filters were applied. However, requests involving sorting without active filters showed only minor improvements in filter option retrieval, indicating a potential area for further optimisation.

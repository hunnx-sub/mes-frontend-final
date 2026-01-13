# 1번
> 시뮬레이터 > MQTT > 미들웨어 > MySQL > 백엔드API > 대시보드

humidity 습도 추가
**Python code**
```python
base_humidity = 55  # 일반적인 실내 습도 기준 (40-60%)
humidity = round(base_humidity + random.uniform(-15, 25), 2)  # 40~80% 범위
```

# 2번
>제공한 쿼리를 이용해 해당 API를 추가해서 Dashboard에 표시하세요.(결함률은 소숫점 1자리까지 표시하세요.)

GET /api/dashboard/defectRate API 추가

**SQL**
```sql
SELECT 
    COUNT(*) as total_count,
    SUM( CASE WHEN is_defect = 1 THEN 1 ELSE 0 END ) as defect_count
FROM plc_production_log
WHERE date_format(timestamp, '%Y-%m-%d') = '2026-01-13'
```

```
결함률 = 결함수 / 전체수 * 100
```

# 3번

대시보드를 어떤 방식으로든 UI를 이쁘게 자신의 스타일로 변형해보세요.

GPT, Claude 등 LLM모든 도구 사용 가능
(단, API연동은 모두 되야함, 2번의 API 포함 4개의 API)


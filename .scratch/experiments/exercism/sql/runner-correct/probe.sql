CREATE TABLE answer AS SELECT city, sum(amount) AS total FROM sales GROUP BY city ORDER BY city;

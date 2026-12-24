CREATE TABLE answer AS SELECT city, max(amount) AS total FROM sales GROUP BY city;

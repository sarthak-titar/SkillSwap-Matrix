USE skillswap;

INSERT INTO users (id, name, email, password_hash, role) VALUES
  (1, 'Admin', 'admin@sarthak.com', '$2b$10$LJSKxPvOa49DUcQ.A/BP6euzskKeVovKZfrUr119jEI1bfYtE/sJO', 'admin');

INSERT INTO skills (id, name) VALUES
  (1, 'CPP'), (2, 'OOPJ'), (3, 'WPT'), (4, 'ADS');

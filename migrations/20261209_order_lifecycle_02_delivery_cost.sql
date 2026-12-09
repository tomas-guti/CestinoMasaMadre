ALTER TABLE Pedido
    ADD COLUMN costo_envio INT NOT NULL DEFAULT 0 AFTER tipo_entrega;

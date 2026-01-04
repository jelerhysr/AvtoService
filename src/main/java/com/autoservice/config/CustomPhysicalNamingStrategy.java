package com.autoservice.config;

import org.hibernate.boot.model.naming.Identifier;
import org.hibernate.boot.model.naming.PhysicalNamingStrategy;
import org.hibernate.engine.jdbc.env.spi.JdbcEnvironment;

public class CustomPhysicalNamingStrategy implements PhysicalNamingStrategy {

    @Override
    public Identifier toPhysicalCatalogName(Identifier name, JdbcEnvironment jdbcEnvironment) {
        return applyQuotes(name);
    }

    @Override
    public Identifier toPhysicalSchemaName(Identifier name, JdbcEnvironment jdbcEnvironment) {
        return applyQuotes(name);
    }

    @Override
    public Identifier toPhysicalTableName(Identifier name, JdbcEnvironment jdbcEnvironment) {
        return applyQuotes(name);
    }

    @Override
    public Identifier toPhysicalSequenceName(Identifier name, JdbcEnvironment jdbcEnvironment) {
        return applyQuotes(name);
    }

    @Override
    public Identifier toPhysicalColumnName(Identifier name, JdbcEnvironment jdbcEnvironment) {
        // Сохраняем имя столбца как есть (из аннотации @Column) и применяем кавычки
        return applyQuotes(name);
    }

    private Identifier applyQuotes(Identifier identifier) {
        if (identifier == null) {
            return null;
        }
        // Возвращаем идентификатор с кавычками для сохранения регистра
        // В Hibernate 6 используем Identifier.toIdentifier() с isQuoted = true
        return Identifier.toIdentifier(identifier.getText(), true);
    }
}


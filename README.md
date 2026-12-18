
# Лабораторная работа №3

[![CI](https://github.com/USERNAME/TestingPS-Lab3/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/USERNAME/TestingPS-Lab3/actions/workflows/ci.yml)

**Дисциплина:** Тестирование программного обеспечения.

**Тема:** Автоматизация UI-тестов и построение CI/CD-пайплайна с блокирующими quality gates.

**Выполнил:** Рыбаков Илья, ПВ-231.

## Тестируемое приложение

Интернет-магазин Clothify.

Исходный проект: https://github.com/Sajid788/edgistify-Assignment

## Автоматизированное тестирование

| Уровень тестирования | Количество тестов |
|---|---:|
| Unit | 30 |
| Integration | 12 |
| E2E | 6 |
| Всего | 48 |

## Quality Gates

- Успешное прохождение всех автоматизированных тестов.
- Покрытие строк контроллеров и middleware не менее 80%.
- Отсутствие критических уязвимостей зависимостей.
- Успешное прохождение статического анализа.

## CI/CD

Unit и Security → Integration → E2E → Build → Release.
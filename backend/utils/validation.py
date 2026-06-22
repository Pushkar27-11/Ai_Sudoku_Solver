Board = list[list[int]]
Cell = tuple[int, int]
Conflict = dict[str, int | str | list[Cell]]


def has_conflicts(board: Board) -> bool:
    return bool(find_conflicts(board))


def find_conflicts(board: Board) -> list[Conflict]:
    conflicts: list[Conflict] = []

    for row_index, row in enumerate(board):
        conflicts.extend(_find_unit_conflicts("row", row_index, row, row_index, None))

    for column_index, column in enumerate(_columns(board)):
        conflicts.extend(
            _find_unit_conflicts("column", column_index, column, None, column_index),
        )

    for box_index, cells in enumerate(_box_cells(board)):
        values = [value for _, _, value in cells]
        positions = [(row, column) for row, column, _ in cells]
        conflicts.extend(_find_position_conflicts("box", box_index, values, positions))

    return conflicts


def _units_have_duplicates(units: list[list[int]]) -> bool:
    for unit in units:
        values = [value for value in unit if value != 0]

        if len(values) != len(set(values)):
            return True

    return False


def _find_unit_conflicts(
    unit: str,
    index: int,
    values: list[int],
    row_index: int | None,
    column_index: int | None,
) -> list[Conflict]:
    positions = [
        (
            row_index if row_index is not None else position,
            column_index if column_index is not None else position,
        )
        for position in range(9)
    ]
    return _find_position_conflicts(unit, index, values, positions)


def _find_position_conflicts(
    unit: str,
    index: int,
    values: list[int],
    positions: list[Cell],
) -> list[Conflict]:
    conflicts: list[Conflict] = []

    for value in range(1, 10):
        cells = [positions[item_index] for item_index, item in enumerate(values) if item == value]

        if len(cells) > 1:
            conflicts.append(
                {
                    "unit": unit,
                    "index": index,
                    "value": value,
                    "cells": cells,
                },
            )

    return conflicts


def _columns(board: Board) -> list[list[int]]:
    return [
        [board[row_index][column_index] for row_index in range(9)]
        for column_index in range(9)
    ]


def _boxes(board: Board) -> list[list[int]]:
    return [[value for _, _, value in box] for box in _box_cells(board)]


def _box_cells(board: Board) -> list[list[tuple[int, int, int]]]:
    boxes = []

    for box_row in range(0, 9, 3):
        for box_column in range(0, 9, 3):
            boxes.append(
                [
                    (row, column, board[row][column])
                    for row in range(box_row, box_row + 3)
                    for column in range(box_column, box_column + 3)
                ],
            )

    return boxes

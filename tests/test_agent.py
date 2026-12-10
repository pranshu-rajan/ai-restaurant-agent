from restaurant_agent import MENU, find_menu_item, initial_state


def test_find_menu_item_exact_and_fuzzy():
    assert find_menu_item("pizza") == "pizza"
    assert find_menu_item("Margherita Pizza") == "pizza"
    assert find_menu_item("burgr") == "burger"
    assert find_menu_item("sushi") is None


def test_initial_state_defaults():
    state = initial_state()
    assert state["status"] == "new"
    assert state["order_retries"] == 3
    assert state["cook_retries"] == 2
    assert state["serve_retries"] == 2
    assert MENU["pasta"] == 0

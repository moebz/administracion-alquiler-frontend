import { describe, expect, it } from "vitest";
import { armarTextoDeExpensas } from "./textos";

describe("armarTextoDeExpensas", () => {
  it("dice a quien le tocan las expensas", () => {
    // Act
    // Armar el texto con las expensas a cargo del propietario y a cargo del inquilino.
    const delPropietario = armarTextoDeExpensas({ expensas_a_cargo_de: "PROPIETARIO" });
    const delInquilino = armarTextoDeExpensas({ expensas_a_cargo_de: "INQUILINO" });

    // Assert
    // Verificar que le habla al propietario en cada caso.
    expect(delPropietario).toBe("A tu cargo");
    expect(delInquilino).toBe("A cargo del inquilino");
  });
});
